import "server-only";

/**
 * Whether this deployment sells plans: `KUBESEC_BILLING_ENABLED=true`, off otherwise, as in
 * core-api (backend D-118). Read per request: the root layout is dynamic, so a restart with another
 * value needs no new build.
 */
export const billingEnabled = () => process.env.KUBESEC_BILLING_ENABLED === "true";
