import { Link } from "@tanstack/react-router";

export function SignInPrompt({ text }: { text: string }) {
  return (
    <div className="card mx-auto max-w-md text-center">
      <p>{text}</p>
      <Link to="/ingresar" className="btn mt-3">Ingresar</Link>
    </div>
  );
}
