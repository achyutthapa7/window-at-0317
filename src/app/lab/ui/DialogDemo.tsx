"use client";

import { useState } from "react";
import { Button } from "@/ui/Button/Button";
import { Dialog } from "@/ui/Dialog/Dialog";
import { LiveRegion } from "@/ui/LiveRegion/LiveRegion";

export function DialogDemo() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <>
      <Button onClick={() => setOpen(true)}>Report this moment</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Report this moment"
        description="Reports are private and reviewed by a person."
      >
        <Button
          variant="primary"
          onClick={() => {
            setOpen(false);
            setMessage("Thank you. Your report was received.");
          }}
        >
          Send report
        </Button>
      </Dialog>
      <LiveRegion message={message} />
    </>
  );
}
