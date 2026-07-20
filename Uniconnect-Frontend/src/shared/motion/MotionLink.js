import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { pressHover, pressTap, pressTransition, navHover, navTap, backHover, backTap } from "./presets";

const BaseMotionLink = motion.create(Link);

const variantMotion = {
  default: { hover: pressHover, tap: pressTap },
  nav: { hover: navHover, tap: navTap },
  back: { hover: backHover, tap: backTap }
};

function MotionLink({ className = "", variant = "default", children, ...props }) {
  const motionPreset = variantMotion[variant] || variantMotion.default;

  return (
    <BaseMotionLink
      className={className}
      whileHover={motionPreset.hover}
      whileTap={motionPreset.tap}
      transition={pressTransition}
      {...props}
    >
      {children}
    </BaseMotionLink>
  );
}

export default MotionLink;
