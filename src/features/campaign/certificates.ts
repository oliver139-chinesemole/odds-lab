/** The printable certificates and the Casino Night level that earns each. */
export const CERTIFICATES = {
  graduate: { level: 'cn-01', path: '/certificate', title: 'Graduate Certificate', seal: 'GRADUATE' },
  advanced: {
    level: 'cn-03',
    path: '/certificate/advanced',
    title: 'Advanced Certificate',
    seal: 'ADVANCED',
  },
} as const;

export type CertificateKind = keyof typeof CERTIFICATES;

/** The certificate a level earns, if any. */
export const certificateFor = (levelId: string) =>
  Object.values(CERTIFICATES).find((c) => c.level === levelId);
