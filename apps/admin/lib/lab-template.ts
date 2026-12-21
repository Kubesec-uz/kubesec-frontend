/**
 * What "+ Yangi lab shabloni" opens with: a small valid `k8s` lab in the contract's format
 * (`api/lab-template.schema.json`), the shape of the seed lab `netpol-default-deny`. Its texts are
 * lab content, which is written in Uzbek (phase 2 adds translations beside it), so they stay
 * Uzbek in every interface language and the editor marks them `lang="uz"` (D-19.23).
 */
export const STARTER_TEMPLATE = `id: yangi-lab
version: 1
title: "Yangi lab"
description: "Talabaga koʻrinadigan qisqa tavsif."
kind: k8s
category: Kubernetes
access: { plan: free, warm_pool: 0 }
resources: { cpu: "1", memory: "1Gi", ttl_minutes: 30, extend_minutes: 15, max_extends: 1 }
setup:
  - apply:
      manifest: |
        apiVersion: v1
        kind: Namespace
        metadata:
          name: team-a
tasks:
  - id: t1
    text: "team-a uchun default-deny NetworkPolicy yarating."
    checks: [policy-exists]
checks:
  - id: policy-exists
    type: k8s_resource
    title: "NetworkPolicy team-a da mavjud"
    api_version: networking.k8s.io/v1
    kind: NetworkPolicy
    namespace: team-a
    expect: { exists: true }
    points: 100
pass_points: 100
`;
