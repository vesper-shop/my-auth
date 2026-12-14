import { siGithub, siGoogle } from "simple-icons";
import type { Provider } from "../server/providers.ts";

export const BRANDS = { github: siGithub, google: siGoogle };

export default function BrandIcon(props: { brand: Provider }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
      <path d={BRANDS[props.brand].path} />
    </svg>
  );
}
