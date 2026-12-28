import { useEffect, useRef, useState } from "react";

export const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";

let scriptPromise;
let initialized = false;
let activeHandler = null; // the button that was clicked last

function loadGoogle() {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => {
      scriptPromise = undefined;
      script.remove();
      reject(new Error("load failed"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** Google's own sign-in button. onCredential receives the ID token. */
export default function GoogleButton({ onCredential, text = "continue_with" }) {
  const box = useRef(null);
  const handler = useRef(onCredential);
  handler.current = onCredential;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadGoogle()
      .then((google) => {
        if (cancelled || !box.current) return;
        if (!initialized) {
          google.accounts.id.initialize({
            client_id: googleClientId,
            use_fedcm_for_button: true, // browser dialog instead of a popup, where supported
            callback: (res) => activeHandler?.current(res.credential),
          });
          initialized = true;
        }
        activeHandler = handler;
        box.current.replaceChildren();
        google.accounts.id.renderButton(box.current, {
          theme: "outline",
          size: "large",
          shape: "pill",
          text,
          width: Math.min(box.current.offsetWidth, 400),
          click_listener: () => {
            activeHandler = handler;
          },
        });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [text]);

  if (failed) {
    return <p role="alert" className="text-center text-sm text-rose-600">Google sign-in couldn't load. Check your connection.</p>;
  }
  return <div ref={box} className="flex min-h-[44px] w-full justify-center" />;
}