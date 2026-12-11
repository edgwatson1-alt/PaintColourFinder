// Joins class names, skipping false and empty ones: cx(styles.tile, locked && styles.locked).
export const cx = (...names) => names.filter(Boolean).join(' ')
