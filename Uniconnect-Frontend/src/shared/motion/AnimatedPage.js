import { motion } from "framer-motion";
import { pageTransition, pageVariants } from "./presets";

function AnimatedPage({ children, className = "" }) {
  return (
    <motion.div
      className={className}
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={pageTransition}
    >
      {children}
    </motion.div>
  );
}

export default AnimatedPage;
