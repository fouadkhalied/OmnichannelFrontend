import { useState } from "react";
import { useCreateBroadcast } from "@/hooks/use-broadcasts";
import { useLanguage } from "@/hooks/use-language";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Radio } from "lucide-react";

export function CreateBroadcastDialog() {
  const [open, setOpen] = useState(false);
  const { mutate, isPending } = useCreateBroadcast();
  const { t } = useLanguage();
  
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [platforms, setPlatforms] = useState<string[]>([]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !message || platforms.length === 0) return;

    mutate({
      name,
      message,
      platforms
    }, {
      onSuccess: () => {
        setOpen(false);
        setName("");
        setMessage("");
        setPlatforms([]);
      }
    });
  };

  const togglePlatform = (p: string) => {
    setPlatforms(prev => 
      prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-primary text-white shadow-lg hover:shadow-xl transition-all gap-2 rounded-xl">
          <Plus className="h-4 w-4" />
          {t("new_broadcast")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <Radio className="h-5 w-5 text-primary" />
            {t("new_broadcast")}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-sm font-medium text-foreground">{t("broadcast_name")}</Label>
            <Input 
              id="name" 
              value={name} 
              onChange={(e) => setName(e.target.value)}
              className="rounded-xl border-border focus:border-primary focus:ring-primary/20"
              placeholder="e.g. Ramadan Promo 2024"
            />
          </div>

          <div className="space-y-3">
            <Label className="text-sm font-medium text-foreground">{t("select_platforms")}</Label>
            <div className="flex gap-4">
              {['whatsapp', 'facebook', 'instagram'].map((p) => (
                <div key={p} className="flex items-center space-x-2 rtl:space-x-reverse">
                  <Checkbox 
                    id={p} 
                    checked={platforms.includes(p)}
                    onCheckedChange={() => togglePlatform(p)}
                  />
                  <label htmlFor={p} className="text-sm font-medium capitalize cursor-pointer select-none">
                    {t(p as any)}
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="message" className="text-sm font-medium text-foreground">{t("message_content")}</Label>
            <Textarea 
              id="message" 
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="min-h-[120px] rounded-xl border-border focus:border-primary focus:ring-primary/20 resize-none"
              placeholder="Hello {name}, check out our new offers..."
            />
            <p className="text-xs text-muted-foreground text-right">
              {message.length} chars
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-xl">
              {t("cancel")}
            </Button>
            <Button 
              type="submit" 
              disabled={isPending || !name || !message || platforms.length === 0}
              className="rounded-xl bg-primary hover:bg-primary/90 min-w-[100px]"
            >
              {isPending ? "Creating..." : t("create")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
