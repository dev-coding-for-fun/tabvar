import { Toaster as Sonner, type ToasterProps } from "sonner";
import { useTheme } from "~/ui/lib/theme";

function Toaster({ ...props }: ToasterProps) {
  const { resolvedTheme } = useTheme();

  return (
    <Sonner
      theme={resolvedTheme}
      position="top-center"
      toastOptions={{
        classNames: {
          toast:
            "bg-card text-card-foreground border border-border shadow-md font-sans",
          description: "text-muted-foreground",
          actionButton: "bg-primary text-primary-foreground",
          cancelButton: "bg-secondary text-secondary-foreground",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
