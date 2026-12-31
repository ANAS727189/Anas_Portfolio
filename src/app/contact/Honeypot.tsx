import React from 'react'

/**
 * Off-screen checkbox that people never see or tab to. A checkbox, because
 * browser and password-manager autofill can fill hidden text fields.
 */
const Honeypot = React.forwardRef<HTMLInputElement>((_props, ref) => (
  <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
    <input ref={ref} type="checkbox" name="hp_extra" tabIndex={-1} autoComplete="off" />
  </div>
))
Honeypot.displayName = 'Honeypot'

export default Honeypot
