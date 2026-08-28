/* eslint-disable */
import { motion } from "framer-motion";
import logoDark from '../../assets/sbc-logo-dark1.svg';
import logoBright from '../../assets/sbc-logo-bright.svg';

const FloatingLoader = ({ type = "dots" }) => {
    if (type === "logo") {
        return (
            <div className="flex flex-col items-center justify-center">
                <motion.div
                    animate={{ scale: [0.95, 1.05, 0.95], opacity: [0.5, 1, 0.5] }}
                    transition={{
                        duration: 2,
                        repeat: Infinity,
                        ease: "easeInOut"
                    }}
                    className="relative h-8 w-auto min-w-[120px]"
                >
                    <img src={logoBright} alt="Loading..." className="absolute inset-0 w-full h-full object-contain dark:hidden" />
                    <img src={logoDark} alt="Loading..." className="absolute inset-0 w-full h-full object-contain hidden dark:block" />
                </motion.div>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((dot) => (
                <motion.div
                    key={dot}
                    animate={{ y: [0, -6, 0] }}
                    transition={{
                        duration: 0.6,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: dot * 0.1
                    }}
                    // 'bg-current' ensures it inherits text color (e.g. white inside a button, or dark on a light background)
                    className="w-1.5 h-1.5 bg-white rounded-full"
                />
            ))}
        </div>
    );
};

export default FloatingLoader;