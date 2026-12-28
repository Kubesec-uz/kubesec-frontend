# syntax=docker/dockerfile:1
#
# One Dockerfile for both Next.js apps (standalone output, non-root) and, as the separate target
# `auth-theme`, for the sign-in theme of the identity server. The last stage is the app.
#   docker buildx build --build-arg APP=web   -t kubesec-web .
#   docker buildx build --build-arg APP=admin -t kubesec-admin .
# The container listens on 3000.

# The Node image is a literal FROM line, pinned by digest, so Dependabot can update both.
# `--build-arg NODE_IMAGE=…` (GitLab CI) still overrides it: the default names the stage below.
ARG NODE_IMAGE=node-image
FROM node:22.24.0-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400 AS node-image

# ── node-runtime: the base of the final images, Node without its package managers (D-18.4) ──
# The final images run only `node server.js` or `cp`. npm, npx, corepack and yarn stay in the build
# stages; here they go, and with them npm's bundled packages that Trivy's gate fails on (cross-spawn
# 7.0.6, CVE-2026-137199, in npm 10.9.9 of the Node 22 image).
# busybox comes newer from Alpine's own branch: the pinned image still has 1.38.0-r9 (CVE-2026-124747,
# D-19.99). Remove that line when a newer Node image has the fix.
FROM ${NODE_IMAGE} AS node-runtime
RUN apk upgrade --no-cache busybox busybox-binsh ssl_client
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
      /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
      /usr/local/bin/yarn /usr/local/bin/yarnpkg /opt/yarn-v* \
 && node --version

# ── base: Node + pnpm (version from package.json "packageManager", via corepack) ──
FROM ${NODE_IMAGE} AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    NEXT_TELEMETRY_DISABLED=1 \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /repo

# ── deps: download every package from the lockfile only (cached until it changes) ──
FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm fetch --frozen-lockfile

# ── build: install offline from the fetched store, build one app ──
# APP comes after the install, so web and admin share that layer.
FROM deps AS build
COPY . .
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --offline
ARG APP=web
# NEXT_PUBLIC_* values are built into the bundle; everything else is read at run time.
ARG NEXT_PUBLIC_USE_MOCKS=false
ARG NEXT_PUBLIC_LESSON_HLS_URL=
ENV NEXT_PUBLIC_USE_MOCKS=$NEXT_PUBLIC_USE_MOCKS \
    NEXT_PUBLIC_LESSON_HLS_URL=$NEXT_PUBLIC_LESSON_HLS_URL
# Next.js keeps its build cache (Turbopack's included) in .next/cache: a cache mount per app, so a
# changed line rebuilds from a warm cache (backend D-194).
RUN --mount=type=cache,id=kubesec-next-web,target=/repo/apps/web/.next/cache \
    --mount=type=cache,id=kubesec-next-admin,target=/repo/apps/admin/.next/cache \
    pnpm --filter "@kubesec/${APP}" build

# ── auth-theme: the sign-in pages and e-mails as a theme JAR for the identity server ──
#   docker build --target auth-theme -t kubesec-auth-theme .
# The image only carries the files; run it with a volume at /out and it copies the JARs there.
FROM deps AS auth-theme-build
# The JAR is put together by Maven.
RUN apk add --no-cache maven
COPY . .
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --offline
RUN --mount=type=cache,id=maven-repo,target=/root/.m2 \
    pnpm --filter @kubesec/auth-theme build:jar

# The identity server's sign-in delays (D-19.100), a second JAR; its unit tests run here.
FROM maven:3.10.2-eclipse-temurin-27-alpine@sha256:6fdeb96964873346e2e93372cd271dd7519251575add06a39b3a8d4268b2de44 AS sign-in-delays-build
WORKDIR /src
COPY apps/auth-theme/sign-in-delays ./
RUN --mount=type=cache,id=maven-repo-delays,target=/root/.m2 \
    mvn --batch-mode --no-transfer-progress package

FROM node-runtime AS auth-theme
COPY --from=auth-theme-build /repo/apps/auth-theme/dist_keycloak/kubesec-auth-theme.jar /theme/
COPY --from=sign-in-delays-build /src/target/kubesec-sign-in-delays.jar /theme/
CMD ["cp", "/theme/kubesec-auth-theme.jar", "/theme/kubesec-sign-in-delays.jar", "/out/"]

# ── runtime: only the standalone server, its traced node_modules and static assets ──
FROM node-runtime AS runtime
ARG APP=web
ARG NEXT_PUBLIC_USE_MOCKS=false
ARG NEXT_PUBLIC_LESSON_HLS_URL=
# The values built into the bundle, as labels: kubesec-deploy pulls a CI image only when they are
# the ones it would build with (backend D-196).
LABEL org.opencontainers.image.title="kubesec-${APP}" \
      org.opencontainers.image.description="KubeSec.uz ${APP} (Next.js standalone)" \
      uz.kubesec.build-arg.NEXT_PUBLIC_USE_MOCKS="${NEXT_PUBLIC_USE_MOCKS}" \
      uz.kubesec.build-arg.NEXT_PUBLIC_LESSON_HLS_URL="${NEXT_PUBLIC_LESSON_HLS_URL}"
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
WORKDIR /app
# The official image ships an unprivileged "node" user (uid/gid 1000).
COPY --link --from=build --chown=1000:1000 /repo/apps/${APP}/.next/standalone ./
COPY --link --from=build --chown=1000:1000 /repo/apps/${APP}/.next/static ./apps/${APP}/.next/static
WORKDIR /app/apps/${APP}
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/ || exit 1
CMD ["node", "server.js"]
