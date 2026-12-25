import type { ReactNode } from "react";
import { Cloth, Medallion } from "./Print";

/** Cloth on one side, a form on the other. On a phone the cloth is a band at the top. */
export default function Split({ children, onCloth }: { children: ReactNode; onCloth?: ReactNode }) {
  return (
    <div className="grid min-h-svh bg-surface max-lg:grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,1fr)_minmax(480px,45%)]">
      <Cloth className={`grid place-items-center ${onCloth ? "max-lg:py-8" : "max-lg:h-40"}`}>
        <Medallion className="absolute left-1/2 top-1/2 -z-10 w-[640px] -translate-x-1/2 -translate-y-1/2 lg:w-[max(760px,min(100%,96vh))]" />
        {onCloth}
      </Cloth>
      <div className="flex justify-center px-5 py-10 lg:items-center">{children}</div>
    </div>
  );
}
