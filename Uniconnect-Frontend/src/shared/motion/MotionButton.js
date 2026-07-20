import { motion } from "framer-motion";
import { backHover, backTap, pressHover, pressTap, pressTransition } from "./presets";

const variantMotion = {
  default: { hover: pressHover, tap: pressTap },
  back: { hover: backHover, tap: backTap }
};

function MotionButton({ className = "", variant = "default", children, disabled, ...props }) {
  const motionPreset = variantMotion[variant] || variantMotion.default;

  return (
    <motion.button
      className={className}
      whileHover={disabled ? undefined : motionPreset.hover}
      whileTap={disabled ? undefined : motionPreset.tap}
      transition={pressTransition}
      disabled={disabled}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export default MotionButton;
