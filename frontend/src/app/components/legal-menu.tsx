import { Link } from "react-router-dom";
import { CircleHelp } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "./ui/dropdown-menu";

export default function LegalMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" title="Legal and support" aria-label="Legal and support"
          className="inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          <CircleHelp className="size-5" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>Operated by Akyra Studios</DropdownMenuLabel>
        <DropdownMenuItem asChild><Link to="/privacy-policy">Privacy policy</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link to="/terms">Terms &amp; conditions</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link to="/privacy">Data controls</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><a href="mailto:mann@akyrastudios.com">Contact Akyra Studios</a></DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
