"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { HELP_FAQ } from "@/lib/helpFaq";
import styles from "./HelpWidget.module.css";

export default function HelpWidget() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const buttonRef = useRef(null);
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const titleId = useId();
  const panelId = `${titleId}-panel`;

  function close() {
    setOpen(false);
    setExpanded(null);
    requestAnimationFrame(() => buttonRef.current?.focus());
  }

  useEffect(() => {
    if (!open) return undefined;
    closeRef.current?.focus();

    function onKey(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    }

    function onPointerDown(event) {
      const target = event.target;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      close();
    }

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <div className={styles.dock}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.button}
        aria-label="Help"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => (open ? close() : setOpen(true))}
      >
        Help
      </button>
      {open ? (
        <section ref={panelRef} id={panelId} className={styles.panel} role="dialog" aria-labelledby={titleId}>
          <div className={styles.header}>
            <h2 id={titleId} className={styles.title}>
              Help
            </h2>
            <button ref={closeRef} type="button" className={styles.close} onClick={close} aria-label="Close help">
              Close
            </button>
          </div>
          <ul className={styles.list}>
            {HELP_FAQ.map((item) => {
              const isOpen = expanded === item.question;
              return (
                <li key={item.question}>
                  <button
                    type="button"
                    className={styles.question}
                    aria-expanded={isOpen}
                    onClick={() => setExpanded(isOpen ? null : item.question)}
                  >
                    {item.question}
                  </button>
                  {isOpen ? (
                    <p className={styles.answer}>
                      {item.answer}
                      {item.href ? (
                        <>
                          {" "}
                          <Link href={item.href} className={styles.answerLink}>
                            Privacy note
                          </Link>
                        </>
                      ) : null}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
