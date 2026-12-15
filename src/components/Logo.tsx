export function Logo({ size = 40 }: { size?: number }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}logo.svg`}
      width={size}
      height={size}
      alt="BrainGuide"
      style={{ borderRadius: size * 0.22, display: 'block' }}
    />
  )
}
