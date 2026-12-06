import { Link } from "@tanstack/react-router";

export function NotFound() {
  return (
    <div className="card mx-auto max-w-md text-center">
      <p className="text-5xl font-extrabold text-clay">404</p>
      <h1 className="mt-2 text-xl font-bold">Este camino no lleva a ningún lado</h1>
      <p className="mt-1 text-sm text-stone-600">La página no existe o cambió de dirección.</p>
      <Link to="/" className="btn mt-4">Volver al inicio</Link>
    </div>
  );
}
