import { RefreshCw } from "lucide-react";
import { Button } from "./Button";
import { Spinner } from "./Spinner";

export function RefreshButton({ loading, onClick }: { loading: boolean; onClick: () => void }) {
  return (
    <Button type="button" variant="secondary" size="sm" onClick={onClick} disabled={loading}>
      {loading ? <Spinner className="h-3.5 w-3.5" /> : <RefreshCw className="h-3.5 w-3.5" />}
      Làm mới
    </Button>
  );
}
