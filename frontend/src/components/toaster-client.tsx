'use client';

import { useEffect, useState } from 'react';

export function ToasterClient() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [Comp, setComp] = useState<React.ComponentType<any> | null>(null);

  useEffect(() => {
    import('sonner').then((mod) => setComp(() => mod.Toaster));
  }, []);

  if (!Comp) return null;
  return <Comp position="top-center" richColors closeButton dir="rtl" />;
}
