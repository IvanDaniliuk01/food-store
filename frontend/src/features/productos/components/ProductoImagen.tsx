import { useState } from 'react'

interface ProductoImagenProps {
  nombre: string
  url: string | null
  className?: string
}

/** Imagen del producto con un placeholder si no hay URL o si la imagen no carga. */
export function ProductoImagen({ nombre, url, className = '' }: ProductoImagenProps) {
  const [fallo, setFallo] = useState(false)
  if (!url || fallo) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-marca-100 to-amber-100 text-3xl font-bold text-marca-700 ${className}`}
        role="img"
        aria-label={nombre}
      >
        {nombre.charAt(0).toUpperCase()}
      </div>
    )
  }
  return <img src={url} alt={nombre} loading="lazy" onError={() => setFallo(true)} className={`object-cover ${className}`} />
}
