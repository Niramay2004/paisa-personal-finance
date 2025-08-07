import { CreditCard } from "lucide-react";

export default function Cards() {
  return (
    <div className="container mx-auto py-6">
      <h1 className="text-3xl font-bold mb-6">Payment Cards</h1>
      <div className="text-center py-12">
        <CreditCard className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
        <h3 className="text-xl font-semibold mb-2">Cards Coming Soon</h3>
        <p className="text-muted-foreground">
          Card management features will be available in a future update.
        </p>
      </div>
    </div>
  );
}