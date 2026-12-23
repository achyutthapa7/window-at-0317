import type { ReactNode } from "react";
import { Button } from "@/ui/Button/Button";
import styles from "./editor.module.css";

type ActionFormProps = {
  action: (form: FormData) => Promise<void>;
  id: string;
  back: string;
  fields?: Record<string, string>;
  label: string;
  primary?: boolean;
  children?: ReactNode;
};

/** One decision = one small form, so every action works without client JS. */
export function ActionForm({
  action,
  id,
  back,
  fields = {},
  label,
  primary,
  children,
}: ActionFormProps) {
  return (
    <form action={action} className={styles.inline}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="back" value={back} />
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {children}
      <Button type="submit" variant={primary ? "primary" : "quiet"}>
        {label}
      </Button>
    </form>
  );
}
