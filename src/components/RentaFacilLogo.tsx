import React from 'react';

interface RentaFacilLogoProps {
  size?: 'sm' | 'md' | 'lg';
  onDarkHero?: boolean;
  showWordmark?: boolean;
  className?: string;
}

/**
 * Logo geométrico moderno de RentaFácil (Casa arquitectónica + detalle sutil de llave)
 * alineado a la paleta Orgánica Moderna (Terracota, Espresso y Marfil).
 */
export const RentaFacilLogo: React.FC<RentaFacilLogoProps> = ({
  size = 'md',
  onDarkHero = false,
  showWordmark = false,
  className = '',
}) => {
  const dim = size === 'sm' ? 32 : size === 'lg' ? 44 : 36;

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 select-none ${className}`}>
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="44"
          height="44"
          rx="12"
          fill={onDarkHero ? '#B85B3C' : 'var(--primary)'}
        />
        {/* Techo geométrico moderno */}
        <path
          d="M11 23L24 11.8L37 23"
          stroke="#FFFDF9"
          strokeWidth="3.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Cuerpo de casa con detalle de llave integrado en espacio negativo */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M15.6 22.8L24 15.7L32.4 22.8V34.2C32.4 35.42 31.42 36.4 30.2 36.4H17.8C16.58 36.4 15.6 35.42 15.6 34.2V22.8ZM24 21.5C21.95 21.5 20.3 23.15 20.3 25.2C20.3 26.68 21.17 27.96 22.42 28.56L21.78 33.32C21.73 33.68 22.01 34 22.37 34H25.63C25.99 34 26.27 33.68 26.22 33.32L25.58 28.56C26.83 27.96 27.7 26.68 27.7 25.2C27.7 23.15 26.05 21.5 24 21.5Z"
          fill="#FFFDF9"
        />
        <circle cx="24" cy="25.2" r="1.4" fill="#EFE7DA" />
      </svg>

      {showWordmark && (
        <span
          className={`font-display font-bold tracking-tight whitespace-nowrap ${
            size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg'
          } ${onDarkHero ? 'text-[#EFE7DA]' : 'text-[var(--text-primary)]'}`}
        >
          Renta
          <span className={onDarkHero ? 'text-[#E08E73]' : 'text-[var(--primary)]'}>
            Fácil
          </span>
        </span>
      )}
    </span>
  );
};
