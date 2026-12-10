import { useState } from "react";
import AppIcon from "../common/AppIcon.jsx";
import Input from "./Input.jsx";

// PasswordInput extends Input with an accessible show/hide password toggle.
function PasswordInput({ icon, ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      {...props}
      type={visible ? "text" : "password"}
      icon={icon}
      trailing={
        <button
          type="button"
          className="grid place-items-center border-0 bg-transparent p-0 text-brand-icon"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
        >
          <AppIcon name={visible ? "eyeOff" : "eye"} className="h-4 w-4 shrink-0" strokeWidth={1.6} />
        </button>
      }
    />
  );
}

export default PasswordInput;
