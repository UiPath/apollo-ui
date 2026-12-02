import { motion } from 'motion/react';

// The Autopilot Spark mark on a 14x14 grid: the brushstroke "A" as one centreline stroke, running
// from its inner tail to its right tip, and the spark star. Copied from UiPath/Autopilot
// (src/aria/app/src/components/ui/sparkMarkPaths.ts), which owns the geometry.
const SPARK_STROKE_PATH =
  'M 6.475 7.942 C 6.466 8 6.443 8.174 6.422 8.289 C 6.401 8.404 6.378 8.518 6.351 8.632 C 6.324 8.745 6.295 8.858 6.262 8.97 C 6.229 9.082 6.194 9.193 6.154 9.303 C 6.114 9.413 6.071 9.522 6.025 9.629 C 5.979 9.736 5.93 9.841 5.877 9.945 C 5.824 10.049 5.768 10.151 5.708 10.251 C 5.648 10.351 5.585 10.45 5.519 10.545 C 5.453 10.64 5.382 10.734 5.309 10.824 C 5.236 10.914 5.16 11.002 5.08 11.086 C 5 11.17 4.917 11.252 4.83 11.329 C 4.744 11.406 4.654 11.48 4.561 11.549 C 4.468 11.618 4.372 11.684 4.273 11.743 C 4.174 11.803 4.072 11.858 3.968 11.906 C 3.864 11.954 3.756 11.998 3.647 12.033 C 3.538 12.067 3.441 12.086 3.314 12.113 C 3.187 12.14 3.012 12.196 2.883 12.197 C 2.754 12.197 2.648 12.16 2.542 12.116 C 2.436 12.072 2.331 12.008 2.248 11.93 C 2.165 11.852 2.095 11.752 2.046 11.649 C 1.997 11.546 1.972 11.428 1.953 11.313 C 1.934 11.198 1.946 11.069 1.934 10.961 C 1.922 10.854 1.884 10.776 1.882 10.668 C 1.88 10.56 1.906 10.43 1.923 10.312 C 1.94 10.194 1.96 10.078 1.982 9.961 C 2.004 9.844 2.029 9.728 2.055 9.612 C 2.081 9.496 2.109 9.381 2.138 9.266 C 2.167 9.151 2.198 9.036 2.23 8.922 C 2.262 8.808 2.296 8.694 2.33 8.581 C 2.364 8.468 2.399 8.355 2.436 8.242 C 2.473 8.129 2.51 8.017 2.549 7.905 C 2.587 7.793 2.627 7.681 2.667 7.57 C 2.707 7.459 2.747 7.348 2.789 7.237 C 2.831 7.126 2.873 7.016 2.917 6.906 C 2.96 6.796 3.005 6.685 3.05 6.576 C 3.095 6.466 3.14 6.358 3.187 6.249 C 3.233 6.14 3.281 6.031 3.329 5.923 C 3.377 5.815 3.426 5.707 3.476 5.6 C 3.526 5.493 3.577 5.386 3.628 5.279 C 3.679 5.172 3.731 5.066 3.784 4.96 C 3.837 4.854 3.891 4.748 3.946 4.643 C 4.001 4.538 4.056 4.434 4.113 4.33 C 4.17 4.226 4.228 4.123 4.287 4.02 C 4.346 3.917 4.406 3.814 4.467 3.713 C 4.528 3.612 4.591 3.511 4.655 3.411 C 4.719 3.311 4.785 3.213 4.853 3.115 C 4.921 3.017 4.99 2.92 5.062 2.825 C 5.134 2.73 5.207 2.637 5.284 2.546 C 5.361 2.455 5.441 2.365 5.526 2.28 C 5.611 2.195 5.698 2.111 5.794 2.038 C 5.89 1.965 5.992 1.891 6.103 1.843 C 6.214 1.795 6.358 1.753 6.462 1.75 C 6.566 1.747 6.627 1.796 6.728 1.823 C 6.829 1.85 6.959 1.869 7.068 1.911 C 7.177 1.953 7.283 2.009 7.381 2.072 C 7.479 2.135 7.572 2.21 7.659 2.289 C 7.746 2.368 7.827 2.455 7.904 2.544 C 7.981 2.633 8.054 2.727 8.123 2.822 C 8.192 2.917 8.257 3.017 8.319 3.117 C 8.382 3.217 8.441 3.319 8.498 3.422 C 8.555 3.525 8.611 3.63 8.664 3.735 C 8.717 3.84 8.769 3.946 8.819 4.053 C 8.869 4.16 8.917 4.268 8.965 4.376 C 9.013 4.484 9.059 4.592 9.105 4.701 C 9.151 4.81 9.195 4.919 9.239 5.029 C 9.283 5.139 9.325 5.249 9.367 5.359 C 9.409 5.469 9.451 5.579 9.492 5.69 C 9.533 5.801 9.574 5.912 9.614 6.023 C 9.654 6.134 9.695 6.245 9.734 6.356 C 9.773 6.467 9.831 6.635 9.85 6.691';

const SPARK_STAR_PATH =
  'M10.314 8.641C10.506 9.652 11.108 10.253 12.118 10.446C11.108 10.638 10.506 11.24 10.314 12.25C10.121 11.24 9.52 10.638 8.509 10.446C9.52 10.253 10.121 9.652 10.314 8.641Z';

// The stroke is measured as 100 units (`pathLength`). An offset of 100 would leave its round cap
// showing as a dot at one end, which then jumps to the other end when the loop restarts. A few
// units more carries the cap off the path, so the stroke is fully gone at both ends of the loop.
const STROKE_LENGTH = 100;
const STROKE_CLEAR = STROKE_LENGTH + 3;

export interface AutopilotSparkMarkProps {
  /** Pixel size of the square mark. */
  size?: number;
  /** Draws the stroke on and off in a loop while true. The whole mark stays still when false. */
  running?: boolean;
  className?: string;
}

/**
 * The Autopilot Spark mark, in `currentColor`. While `running`, the "A" draws itself on from its
 * tail and then off again, every 2.5 seconds, and the star stays still: the loop Autopilot shows
 * while it loads in Studio Web.
 */
export function AutopilotSparkMark({
  size = 16,
  running = true,
  className,
}: AutopilotSparkMarkProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      style={{ overflow: 'visible' }}
    >
      <motion.path
        d={SPARK_STROKE_PATH}
        pathLength={STROKE_LENGTH}
        stroke="currentColor"
        strokeWidth={1.167}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        strokeDasharray={`${STROKE_LENGTH} ${STROKE_CLEAR * 2}`}
        initial={{ strokeDashoffset: running ? STROKE_CLEAR : 0 }}
        animate={{ strokeDashoffset: running ? [STROKE_CLEAR, 0, -STROKE_CLEAR] : 0 }}
        transition={
          running
            ? {
                duration: 2.5,
                ease: 'easeInOut',
                times: [0, 0.5, 1],
                repeat: Number.POSITIVE_INFINITY,
              }
            : { duration: 0 }
        }
      />
      <path d={SPARK_STAR_PATH} fill="currentColor" />
    </svg>
  );
}
