import React from 'react'

interface FileSureLogoProps {
  className?: string
}

/**
 * Purple FILESURE brand mark & uppercase wordmark matching filesure.in.
 */
export const FileSureLogo: React.FC<FileSureLogoProps> = ({ className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Geometric purple F/grid mark inspired by filesure.in */}
        <rect x="2" y="3" width="6" height="22" rx="1.5" fill="#9242BD" />
        <rect x="10" y="3" width="16" height="5.5" rx="1.5" fill="#9242BD" />
        <rect x="10" y="11" width="10" height="5.5" rx="1.5" fill="#9242BD" />
        <rect x="21.5" y="11" width="4.5" height="5.5" rx="1.2" fill="#C48EE3" />
        <rect x="10" y="19" width="5.5" height="6" rx="1.2" fill="#C48EE3" />
      </svg>

      <span className="text-[20px] font-extrabold tracking-tight text-[#9242BD] leading-none">
        FILESURE
      </span>
    </div>
  )
}
