import { useMemo, useState } from "react";
import { SettingsShell } from "./SettingsShell";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Users, UserPlus, Trash2, RotateCcw } from "lucide-react";

type TeamRole = "owner" | "admin" | "agent";
type TeamStatus = "active" | "pending";

type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  status: TeamStatus;
  lastActiveAt: Date | null;
};

export default function SettingsUsersPage() {
  const { isRTL } = useLanguage();
  const { toast } = useToast();
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<TeamRole>("agent");
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(() => [
    {
      id: "user-1",
      name: "Admin",
      email: "admin@gmail.com",
      role: "owner",
      status: "active",
      lastActiveAt: new Date("2026-01-27T09:15:00Z"),
    },
    {
      id: "user-2",
      name: "Nour Hassan",
      email: "nour@mockdata.io",
      role: "admin",
      status: "active",
      lastActiveAt: new Date("2026-01-26T18:05:00Z"),
    },
    {
      id: "user-3",
      name: "Omar Salah",
      email: "omar@mockdata.io",
      role: "agent",
      status: "pending",
      lastActiveAt: null,
    },
  ]);

  const activeMembersCount = useMemo(
    () => teamMembers.filter((member) => member.status === "active").length,
    [teamMembers]
  );
  const pendingMembersCount = useMemo(
    () => teamMembers.filter((member) => member.status === "pending").length,
    [teamMembers]
  );

  const roleOptions = [
    { value: "owner", label: isRTL ? "المالك" : "Owner" },
    { value: "admin", label: isRTL ? "مسؤول" : "Admin" },
    { value: "agent", label: isRTL ? "مندوب" : "Agent" },
  ];

  const statusLabels: Record<TeamStatus, string> = {
    active: isRTL ? "نشط" : "Active",
    pending: isRTL ? "بانتظار التفعيل" : "Pending",
  };

  const roleLabels: Record<TeamRole, string> = {
    owner: isRTL ? "المالك" : "Owner",
    admin: isRTL ? "مسؤول" : "Admin",
    agent: isRTL ? "مندوب" : "Agent",
  };

  const formatLastActive = (date: Date | null) => {
    if (!date) {
      return isRTL ? "لم يسجل بعد" : "Not signed in";
    }

    const formatter = new Intl.DateTimeFormat(isRTL ? "ar-EG" : "en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    return formatter.format(date);
  };

  const getInitials = (name: string) =>
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");

  const handleInviteUser = () => {
    const normalizedEmail = inviteEmail.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!normalizedEmail) {
      toast({
        title: isRTL ? "أدخل البريد الإلكتروني" : "Add an email",
        description: isRTL ? "يرجى إدخال بريد إلكتروني صالح." : "Please provide a valid email address.",
        variant: "destructive",
      });
      return;
    }

    if (!emailRegex.test(normalizedEmail)) {
      toast({
        title: isRTL ? "بريد غير صالح" : "Invalid email",
        description: isRTL ? "تحقق من البريد الإلكتروني وأعد المحاولة." : "Check the email format and try again.",
        variant: "destructive",
      });
      return;
    }

    if (teamMembers.some((member) => member.email.toLowerCase() === normalizedEmail)) {
      toast({
        title: isRTL ? "المستخدم موجود" : "User already added",
        description: isRTL
          ? "هذا البريد الإلكتروني موجود بالفعل ضمن الفريق."
          : "This email address is already part of your team.",
        variant: "destructive",
      });
      return;
    }

    const nameSeed = normalizedEmail.split("@")[0].replace(/[._-]+/g, " ");
    const displayName = nameSeed
      .split(" ")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");

    const newMember: TeamMember = {
      id: `invite-${Date.now()}`,
      name: displayName || normalizedEmail,
      email: normalizedEmail,
      role: inviteRole,
      status: "pending",
      lastActiveAt: null,
    };

    setTeamMembers((prev) => [newMember, ...prev]);
    setInviteEmail("");
    setInviteRole("agent");

    toast({
      title: isRTL ? "تم إرسال الدعوة" : "Invite sent",
      description: isRTL ? "تم إرسال الدعوة إلى البريد الإلكتروني." : "The invitation email has been sent.",
    });
  };

  const handleResendInvite = (member: TeamMember) => {
    toast({
      title: isRTL ? "تمت إعادة الإرسال" : "Invite resent",
      description: isRTL
        ? `تمت إعادة إرسال الدعوة إلى ${member.email}.`
        : `Invitation resent to ${member.email}.`,
    });
  };

  const handleRemoveUser = (memberId: string) => {
    setTeamMembers((prev) => prev.filter((member) => member.id !== memberId));
    toast({
      title: isRTL ? "تمت الإزالة" : "Removed",
      description: isRTL ? "تمت إزالة المستخدم من الفريق." : "The user has been removed from your team.",
    });
  };

  return (
    <SettingsShell
      title={isRTL ? "إدارة المستخدمين" : "Users"}
      description={isRTL ? "تحكم في الفريق والصلاحيات" : "Control team access and permissions"}
    >
      <Card className="rounded-2xl shadow-sm border border-border">
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>{isRTL ? "المستخدمون" : "Users"}</CardTitle>
              <CardDescription>
                {isRTL ? "إدارة وصول الفريق والصلاحيات" : "Manage team access, roles, and invitations"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                  <UserPlus className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium">{isRTL ? "دعوة مستخدم جديد" : "Invite a new user"}</p>
                  <p className="text-sm text-muted-foreground">
                    {isRTL ? "أرسل دعوة عبر البريد وحدد الدور المناسب." : "Send an email invite and assign the right role."}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_auto] gap-3 items-end">
                <div className="space-y-2">
                  <Label>{isRTL ? "البريد الإلكتروني" : "Email address"}</Label>
                  <Input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder={isRTL ? "name@example.com" : "name@example.com"}
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label>{isRTL ? "الدور" : "Role"}</Label>
                  <Select
                    value={inviteRole}
                    onValueChange={(value) => setInviteRole(value as TeamRole)}
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder={isRTL ? "اختر الدور" : "Select role"} />
                    </SelectTrigger>
                    <SelectContent>
                      {roleOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleInviteUser} className="rounded-xl md:mt-6">
                  <UserPlus className="h-4 w-4" />
                  {isRTL ? "إرسال الدعوة" : "Send invite"}
                </Button>
              </div>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">{isRTL ? "نظرة على الفريق" : "Team overview"}</p>
                <Badge variant="outline">
                  {isRTL ? "المقاعد" : "Seats"} {teamMembers.length}/12
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-border bg-background p-3">
                  <p className="text-xs text-muted-foreground">{isRTL ? "مستخدمون نشطون" : "Active users"}</p>
                  <p className="text-2xl font-semibold">{activeMembersCount}</p>
                </div>
                <div className="rounded-lg border border-border bg-background p-3">
                  <p className="text-xs text-muted-foreground">{isRTL ? "دعوات معلقة" : "Pending invites"}</p>
                  <p className="text-2xl font-semibold">{pendingMembersCount}</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {isRTL
                  ? "يمكنك تعيين الأدوار والتحكم في الصلاحيات لكل مستخدم."
                  : "Assign roles to control what each teammate can access."}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{isRTL ? "المستخدم" : "User"}</TableHead>
                  <TableHead>{isRTL ? "الدور" : "Role"}</TableHead>
                  <TableHead>{isRTL ? "الحالة" : "Status"}</TableHead>
                  <TableHead>{isRTL ? "آخر نشاط" : "Last active"}</TableHead>
                  <TableHead className="text-right">{isRTL ? "إجراءات" : "Actions"}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teamMembers.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="text-xs font-semibold">
                            {getInitials(member.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{member.name}</p>
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={member.role === "owner" ? "default" : "secondary"}>
                        {roleLabels[member.role]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={member.status === "active" ? "secondary" : "outline"}>
                        {statusLabels[member.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatLastActive(member.lastActiveAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {member.status === "pending" ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleResendInvite(member)}
                            className="rounded-lg"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {isRTL ? "إعادة" : "Resend"}
                          </Button>
                        ) : null}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveUser(member.id)}
                          className="rounded-lg"
                          disabled={member.role === "owner"}
                          aria-label={isRTL ? "حذف المستخدم" : "Remove user"}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground">
            {isRTL ? "لا يمكن إزالة المالك الأساسي." : "The primary owner can't be removed."}
          </p>
        </CardContent>
      </Card>
    </SettingsShell>
  );
}
