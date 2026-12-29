import { Link } from 'react-router'

export const Introuvable = () => (
  <div className="mx-auto max-w-3xl px-5 py-48 text-center">
    <h1 className="text-5xl text-cerise">Cette page n'est pas à la carte</h1>
    <Link to="/carte" className="bouton-plein mt-8">Voir la carte</Link>
  </div>
)
