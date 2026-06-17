import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Plus, Users, Store, Loader2, ChevronRight, ShieldAlert, Rocket } from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";

type CreateOrgForm = {
    name: string;
    adminEmail: string;
    adminDisplayName: string;
    storeName: string;
};

const defaultForm: CreateOrgForm = {
    name: "",
    adminEmail: "",
    adminDisplayName: "",
    storeName: "",
};

async function createOrganization(form: CreateOrgForm) {
    const res = await fetch("/api/admin/organizations", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: form.name,
            adminEmail: form.adminEmail,
            adminDisplayName: form.adminDisplayName || undefined,
            storeName: form.storeName || undefined,
        }),
    });
    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message ?? "Failed to create organization");
    }
    return res.json();
}

async function fetchOrganizations() {
    const res = await fetch("/api/admin/organizations", {
        credentials: "include",
    });
    if (!res.ok) throw new Error("Failed to load organizations");
    return res.json();
}

export default function AdminOrganizationsPage() {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [, navigate] = useLocation();
    const { toast } = useToast();
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState<CreateOrgForm>(defaultForm);
    const [loading, setLoading] = useState(false);

    const [recentPasswords, setRecentPasswords] = useState<Record<string, string>>({});
    const [successData, setSuccessData] = useState<{
        name: string;
        storeName: string;
        adminEmail: string;
        temporaryPassword: string | null;
    } | null>(null);
    const [successOpen, setSuccessOpen] = useState(false);

    const { data: organizations = [], isLoading: isFetching } = useQuery({
        queryKey: ["/api/admin/organizations"],
        queryFn: fetchOrganizations,
    });

    // Gate: removed so all authenticated users can access

    const handleChange = (field: keyof CreateOrgForm) => (e: React.ChangeEvent<HTMLInputElement>) => {
        setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const result = await createOrganization(form);

            if (result.temporaryPassword) {
                setRecentPasswords(prev => ({
                    ...prev,
                    [result.organizationId]: result.temporaryPassword
                }));
            }

            setSuccessData({
                name: form.name,
                storeName: form.storeName || form.name,
                adminEmail: form.adminEmail,
                temporaryPassword: result.temporaryPassword,
            });
            setSuccessOpen(true);

            toast({
                title: "Organization created",
                description: `${form.name} has been provisioned.`,
            });

            queryClient.invalidateQueries({ queryKey: ["/api/admin/organizations"] });
            setForm(defaultForm);
            setOpen(false);
        } catch (err: any) {
            toast({
                title: "Error",
                description: err.message,
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Layout title="Organization Management">
            <div className="space-y-6 pb-10">
                {/* Hero Header */}
                <div className="mb-10 flex items-start justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-4">
                        <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
                            <Building2 className="h-7 w-7 text-white" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <h1 className="text-2xl font-bold tracking-tight">Organization Management</h1>
                                <Badge variant="secondary" className="text-[10px] font-semibold uppercase tracking-wider bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300">
                                    Super Admin
                                </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                                Provision new organizations, assign administrators, and manage platform tenants.
                            </p>
                        </div>
                    </div>

                    <Dialog open={open} onOpenChange={setOpen}>
                        <DialogTrigger asChild>
                            <Button className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white shadow-lg shadow-violet-500/25 gap-2">
                                <Plus className="h-4 w-4" />
                                New Organization
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[480px]">
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2">
                                    <Building2 className="h-5 w-5 text-violet-600" />
                                    Create Organization
                                </DialogTitle>
                                <DialogDescription>
                                    Provision a new tenant and assign an initial admin. A welcome email with credentials will be sent automatically.
                                </DialogDescription>
                            </DialogHeader>
                            <form onSubmit={handleSubmit} className="space-y-4 mt-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="org-name">Organization Name <span className="text-destructive">*</span></Label>
                                    <Input
                                        id="org-name"
                                        placeholder="e.g. Acme Corp"
                                        value={form.name}
                                        onChange={handleChange("name")}
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="org-store">Store / Workspace Name</Label>
                                    <Input
                                        id="org-store"
                                        placeholder="Defaults to organization name"
                                        value={form.storeName}
                                        onChange={handleChange("storeName")}
                                    />
                                </div>
                                <div className="border-t border-border pt-4 space-y-4">
                                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Admin Account</p>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="admin-email">Admin Email <span className="text-destructive">*</span></Label>
                                        <Input
                                            id="admin-email"
                                            type="email"
                                            placeholder="admin@company.com"
                                            value={form.adminEmail}
                                            onChange={handleChange("adminEmail")}
                                            required
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="admin-name">Admin Display Name</Label>
                                        <Input
                                            id="admin-name"
                                            placeholder="John Doe"
                                            value={form.adminDisplayName}
                                            onChange={handleChange("adminDisplayName")}
                                        />
                                    </div>
                                </div>
                                <div className="flex justify-end gap-2 pt-2">
                                    <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={loading}>
                                        Cancel
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={loading}
                                        className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white"
                                    >
                                        {loading ? (
                                            <>
                                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                Creating…
                                            </>
                                        ) : (
                                            "Create Organization"
                                        )}
                                    </Button>
                                </div>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>

                {/* Stats row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
                    {[
                        { label: "Organizations Created", value: organizations.length, icon: Building2, color: "violet" },
                        { label: "Admins Provisioned", value: organizations.length, icon: Users, color: "indigo" },
                        { label: "Workspaces Active", value: organizations.length, icon: Store, color: "sky" },
                    ].map(({ label, value, icon: Icon, color }) => (
                        <Card key={label} className="border-border/60 bg-card/50 backdrop-blur-sm">
                            <CardContent className="pt-6 flex items-center gap-4">
                                <div className={`h-10 w-10 rounded-xl bg-${color}-100 dark:bg-${color}-900/30 flex items-center justify-center`}>
                                    <Icon className={`h-5 w-5 text-${color}-600 dark:text-${color}-400`} />
                                </div>
                                <div>
                                    <p className="text-2xl font-bold">{value}</p>
                                    <p className="text-xs text-muted-foreground">{label}</p>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* Created list */}
                {organizations.length > 0 ? (
                    <div className="space-y-3">
                        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
                            All Organizations
                        </h2>
                        {organizations.map((org: any) => {
                            const password = recentPasswords[org.organizationId];
                            return (
                                <Card key={org.organizationId} className="border-border/60 hover:border-violet-400/50 transition-colors duration-200 group">
                                    <CardContent className="py-4 flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-4">
                                            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-500 flex items-center justify-center shadow shadow-violet-200 dark:shadow-violet-900/30 flex-shrink-0">
                                                <Building2 className="h-5 w-5 text-white" />
                                            </div>
                                            <div>
                                                <p className="font-semibold text-sm">{org.name}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    {org.adminEmail} · {org.storeName}
                                                    {password && (
                                                        <span className="ml-2 font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                                                            (Password: {password})
                                                        </span>
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <Badge variant="outline" className="text-[10px] border-emerald-400/50 text-emerald-600 dark:text-emerald-400">
                                                Active
                                            </Badge>
                                            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                ) : isFetching ? (
                    <div className="flex items-center justify-center py-20 text-muted-foreground">
                        <Loader2 className="h-8 w-8 animate-spin mr-2" />
                        Loading organizations...
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/70 bg-muted/20 py-24 text-center gap-4">
                        <div className="h-16 w-16 rounded-2xl bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center">
                            <Building2 className="h-8 w-8 text-violet-500" />
                        </div>
                        <div>
                            <p className="font-semibold text-lg">No organizations yet</p>
                            <p className="text-sm text-muted-foreground mt-1">
                                Create your first organization to get started.
                            </p>
                        </div>
                        <Button
                            onClick={() => setOpen(true)}
                            variant="outline"
                            className="border-violet-400/50 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-900/20 gap-2"
                        >
                            <Plus className="h-4 w-4" />
                            Create Organization
                        </Button>
                    </div>
                )}
            </div>
            <SuccessDialog
                open={successOpen}
                onOpenChange={setSuccessOpen}
                data={successData}
            />
        </Layout>
    );
}

function SuccessDialog({ open, onOpenChange, data }: { open: boolean, onOpenChange: (open: boolean) => void, data: any }) {
    if (!data) return null;
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[480px] border-emerald-500/20">
                <DialogHeader>
                    <div className="mx-auto h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center mb-4">
                        <Rocket className="h-6 w-6 text-emerald-600" />
                    </div>
                    <DialogTitle className="text-center text-xl">Organization Provisioned!</DialogTitle>
                    <DialogDescription className="text-center">
                        The new tenant has been successfully created in the system.
                    </DialogDescription>
                </DialogHeader>
                <div className="bg-muted/30 rounded-2xl p-6 space-y-4 border border-border/60">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <p className="text-muted-foreground text-xs uppercase tracking-wider font-semibold">Organization</p>
                            <p className="font-medium mt-0.5">{data.name}</p>
                        </div>
                        <div>
                            <p className="text-muted-foreground text-xs uppercase tracking-wider font-semibold">Store ID</p>
                            <p className="font-medium mt-0.5">{data.storeName}</p>
                        </div>
                        <div className="col-span-2">
                            <p className="text-muted-foreground text-xs uppercase tracking-wider font-semibold">Admin Email</p>
                            <p className="font-medium mt-0.5">{data.adminEmail}</p>
                        </div>
                        {data.temporaryPassword && (
                            <div className="col-span-2 bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/50">
                                <p className="text-emerald-700 dark:text-emerald-400 text-xs uppercase tracking-wider font-bold mb-1">Temporary Password</p>
                                <p className="font-mono text-lg font-bold tracking-wider">{data.temporaryPassword}</p>
                                <p className="text-[10px] text-emerald-600 dark:text-emerald-500 mt-2 italic">Copy this password and provide it to the administrator.</p>
                            </div>
                        )}
                    </div>
                </div>
                <Button onClick={() => onOpenChange(false)} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl py-6">
                    Got it, thanks!
                </Button>
            </DialogContent>
        </Dialog>
    );
}
