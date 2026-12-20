import { execFileSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";
import {
  FAILED,
  LEARNER,
  check,
  learner,
  startSession,
  stopLab,
  terminal,
  terminalRows,
} from "./lab-page.ts";

/**
 * The seed labs on a real lab cluster (step 14): the stack of kubesec-deploy started with
 * `make up LAB_KUBECONFIG=…`, so lab-orchestrator, lab-checker and terminal-gateway run vcluster
 * environments (k8s labs) and KubeVirt machines (linux labs) on the lab host. Every lab is solved
 * two ways, each in a fresh session, a wrong solution is graded with the lab's own message, and an
 * expired session ends and its environment leaves the lab cluster.
 *
 * Run with KUBESEC_LABS_DRIVER=real and:
 * - KUBESEC_LAB_KUBECONFIG: the lab cluster's admin kubeconfig, for kubectl (on PATH) to see an
 *   environment's namespaces go;
 * - KUBESEC_STACK_PSQL (optional): a command that runs psql on the stack's database with SQL on
 *   stdin, run in ../kubesec-deploy. Default `docker compose exec -T postgres psql -U kubesec -d
 *   kubesec`. It moves a session's end to now.
 * lab-01 is skipped when the stack's linux labs are simulated (KUBESEC_LABS_LINUX_DRIVER=fake in
 * the stack's .env, as on a VirtualBox lab host: backend D-176).
 */

const REAL = process.env.KUBESEC_LABS_DRIVER === "real";
const LAB_KUBECONFIG = process.env.KUBESEC_LAB_KUBECONFIG ?? "";
const PSQL =
  process.env.KUBESEC_STACK_PSQL ?? "docker compose exec -T postgres psql -U kubesec -d kubesec";
const DEPLOY = new URL("../../../kubesec-deploy/", import.meta.url).pathname;
const SIMULATED = /^Simulyatsiya: bu sessiya haqiqiy muhitda ishlamayapti/;

test.skip(!REAL, "the stack's labs are fake: labs.spec.ts (KUBESEC_LABS_DRIVER=real for these)");
test.describe.configure({ mode: "serial" });

/** One value from the stack's database. */
function sql(query: string) {
  return execFileSync("sh", ["-c", `${PSQL} -v ON_ERROR_STOP=1 -qAt`], {
    cwd: DEPLOY,
    input: query,
    encoding: "utf8",
  }).trim();
}

/** The namespaces of one environment on the lab cluster (D-134: label kubesec.dev/lab-environment). */
function namespacesOf(environment: string) {
  return execFileSync(
    "kubectl",
    [
      "--kubeconfig",
      LAB_KUBECONFIG,
      "get",
      "namespaces",
      "-l",
      `kubesec.dev/lab-environment=${environment}`,
      "-o",
      "name",
    ],
    { encoding: "utf8" },
  ).trim();
}

let commands = 0;

/**
 * Runs a command in the lab's shell and waits until it is done: the shell then prints a number that
 * the typed line does not contain.
 */
async function shell(page: Page, command: string, timeout = 60_000) {
  commands += 1;
  await terminal(page).locator(".xterm").click();
  await page.keyboard.type(`${command}; echo done-$((${commands}*7))`);
  await page.keyboard.press("Enter");
  await expect(terminalRows(page)).toContainText(`done-${commands * 7}`, { timeout });
}

/** Starts a session of a k8s lab and waits for its shell (a cold virtual cluster takes minutes). */
async function startK8s(page: Page, lesson: string) {
  await startSession(page, lesson);
  await expect(terminalRows(page)).toContainText("$", { timeout: 420_000 });
  await shell(page, "cd ~");
}

const passed = /^Lab bajarildi/;

test("lab-02 pss-fix-privileged: refused as given, then fixed two ways", async ({ browser }) => {
  test.setTimeout(1_200_000);
  const { context, page } = await learner(browser);
  const file = "/home/student/privileged-pod.yaml";
  const ready = "kubectl -n team-a wait pod/debug --for=condition=Ready --timeout=180s";

  // Wrong: the manifest as given. Baseline refuses it, so there is no debug pod.
  await startK8s(page, "lab-02");
  await shell(page, `kubectl apply -f ${file}`);
  await expect(terminalRows(page)).toContainText("violates PodSecurity");
  const wrong = await check(page, "2 / 3 shart bajarildi");
  await expect(wrong).toContainText(
    "team-a da debug podi topilmadi yoki hali Running holatida emas.",
  );

  // Right, one way: the securityContext taken out.
  await shell(
    page,
    `grep -v -e securityContext -e privileged ${file} | kubectl apply -f - && ${ready}`,
    240_000,
  );
  await expect(terminalRows(page)).toContainText("condition met");
  await check(page, passed);
  await stopLab(page);

  // Right, another way, in a fresh session: privileged set to false.
  await startK8s(page, "lab-02");
  await shell(
    page,
    `sed 's/privileged: true/privileged: false/' ${file} | kubectl apply -f - && ${ready}`,
    240_000,
  );
  await check(page, passed);
  await stopLab(page);
  await context.close();
});

/** A NetworkPolicy in team-a, as one line of JSON for `kubectl apply -f -`. */
const policy = (name: string, spec: object) =>
  JSON.stringify({
    apiVersion: "networking.k8s.io/v1",
    kind: "NetworkPolicy",
    metadata: { name, namespace: "team-a" },
    spec,
  });
const DNS_PORTS = [
  { protocol: "UDP", port: 53 },
  { protocol: "TCP", port: 53 },
];
const DEFAULT_DENY = policy("default-deny", {
  podSelector: {},
  policyTypes: ["Ingress", "Egress"],
});
const ALLOW_DNS = policy("allow-dns", {
  podSelector: {},
  policyTypes: ["Egress"],
  egress: [
    {
      to: [
        {
          namespaceSelector: { matchLabels: { "kubernetes.io/metadata.name": "kube-system" } },
          podSelector: { matchLabels: { "k8s-app": "kube-dns" } },
        },
      ],
      ports: DNS_PORTS,
    },
  ],
});
/** One policy instead of two: ingress closed, egress only to port 53 of the cluster's pods. */
const DENY_ALL_BUT_DNS = policy("deny-all-but-dns", {
  podSelector: {},
  policyTypes: ["Ingress", "Egress"],
  egress: [{ to: [{ namespaceSelector: {} }], ports: DNS_PORTS }],
});
const apply = (json: string) => `echo '${json}' | kubectl apply -f -`;

test("lab-03 netpol-default-deny: DNS cut is graded wrong, then fixed two ways", async ({
  browser,
}) => {
  // A learner's NetworkPolicies take effect behind the lab host's Calico tier (backend D-178).
  test.setTimeout(1_200_000);
  const { context, page } = await learner(browser);

  // Wrong: everything denied, DNS too.
  await startK8s(page, "lab-03");
  await shell(page, apply(DEFAULT_DENY));
  const wrong = await check(page, "2 / 3 shart bajarildi");
  await expect(wrong).toContainText("team-a podlaridan DNS so'rovlari javobsiz qolyapti.");

  // Right, one way: DNS to kube-dns allowed next to the default deny.
  await shell(page, apply(ALLOW_DNS));
  await check(page, passed);
  await stopLab(page);

  // Right, another way, in a fresh session: one policy.
  await startK8s(page, "lab-03");
  await shell(page, apply(DENY_ALL_BUT_DNS));
  await check(page, passed);
  await stopLab(page);
  await context.close();
});

test("lab-01 logs-find-crash: a wrong ID is graded wrong, then solved two ways", async ({
  browser,
}) => {
  test.setTimeout(1_500_000);
  const { context, page } = await learner(browser);
  const id = async () => {
    const text = await terminalRows(page).innerText();
    const found = [...text.matchAll(/id=(ERR-[A-Z0-9]{5})/g)].pop()?.[1];
    expect(found, "the error id in the terminal").toBeTruthy();
    return found!;
  };
  const startMachine = async () => {
    await startSession(page, "lab-01");
    await expect(terminalRows(page).or(page.getByText(SIMULATED)).first()).toBeVisible({
      timeout: 600_000,
    });
    if (await page.getByText(SIMULATED).isVisible()) {
      // A learner has one live session: the simulated one would keep the next test from starting.
      await stopLab(page);
      test.skip(true, "the stack's linux labs are simulated (KUBESEC_LABS_LINUX_DRIVER=fake)");
    }
    await expect(terminalRows(page)).toContainText("student@lab:~$", { timeout: 600_000 });
  };

  // Wrong: an ID that is not the session's, and the service still down.
  await startMachine();
  await page.getByLabel("Xato ID").fill("ERR-00000");
  const wrong = await check(page, FAILED);
  await expect(wrong).toContainText("«Xato ID» uchun javob noto'g'ri.");
  await expect(wrong).toContainText("payment-api xizmati ishlamayapti.");

  // Right, one way: the ID from the journal, the service started.
  await shell(page, "sudo journalctl -t payment-api --no-pager | tail -n 2");
  await page.getByLabel("Xato ID").fill(await id());
  await shell(page, "sudo systemctl start payment-api");
  await check(page, passed);
  await stopLab(page);

  // Right, another way, in a fresh machine: the ID from the log file, the service restarted.
  await startMachine();
  await shell(page, "sudo tail -n 2 /var/log/payment/app.log");
  await page.getByLabel("Xato ID").fill(await id());
  await shell(page, "sudo systemctl restart payment-api");
  await check(page, passed);
  await stopLab(page);
  await context.close();
});

test("expiry: a session past its end is ended and its environment removed", async ({ browser }) => {
  test.setTimeout(900_000);
  expect(LAB_KUBECONFIG, "KUBESEC_LAB_KUBECONFIG").not.toBe("");
  const { context, page } = await learner(browser);
  await startK8s(page, "lab-03");

  // The learner's live session ends now; the orchestrator's reaper (every 60 s) expires it.
  const environment = sql(
    `UPDATE labs.sessions SET expires_at = now()
       WHERE user_id = (SELECT id FROM accounts.profiles WHERE lower(email) = '${LEARNER}')
         AND state IN ('ready', 'checking', 'passed', 'failed')
     RETURNING environment->>'environmentId';`,
  );
  expect(environment).toMatch(/^[0-9a-f-]{36}$/);
  expect(namespacesOf(environment)).not.toBe("");

  const ended = page.getByRole("region", { name: "Sessiya yakunlandi" });
  await expect(ended).toBeVisible({ timeout: 240_000 });
  await expect(ended).toContainText("Vaqt tugadi.");
  await expect
    .poll(
      () =>
        sql(
          `SELECT state FROM labs.sessions WHERE environment->>'environmentId' = '${environment}';`,
        ),
      {
        timeout: 60_000,
      },
    )
    .toBe("expired");
  await expect
    .poll(() => namespacesOf(environment), { timeout: 300_000, intervals: [5_000] })
    .toBe("");
  await context.close();
});
