import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { useActiveCirculars } from "@/hooks/api/useCirculars";
import { useUpcomingBirthdays } from "@/hooks/api/useUsers";
import { CircularViewModal } from "@/modules/master/circulars/components/CircularViewModal";
import type { Circular, UpcomingBirthday } from "@/types/api.types";
import { Bell, Cake, FileText, Loader2, Megaphone } from "lucide-react";
import { useState } from "react";

const getInitials = (name: string) =>
    name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("") || "?";

const formatBirthdayDate = (birthday: string) => {
    const [month, day] = birthday.split("-").map(Number);
    if (!month || !day) return birthday;
    return new Date(Date.UTC(2000, month - 1, day)).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
    });
};

const getBirthdayLabel = (birthday: UpcomingBirthday) => {
    if (birthday.isToday) return "Today";
    if (birthday.daysUntil === 1) return "Tomorrow";
    return `In ${birthday.daysUntil} days`;
};

const NoticesContent = ({ notices, onSelect }: { notices: Circular[]; onSelect: (circular: Circular) => void }) => {
    if (notices.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                <Bell className="h-10 w-10 text-muted-foreground/40 mb-2" />
                <p className="text-sm font-semibold text-foreground">All caught up!</p>
                <p className="text-xs text-muted-foreground max-w-xs mt-1">No active announcements or circular notices currently published.</p>
            </div>
        );
    }

    return (
        <div className="max-h-[350px] overflow-y-auto p-3 space-y-1">
            {notices.map((circular) => (
                <NoticeRow key={circular.id} circular={circular} onSelect={() => onSelect(circular)} />
            ))}
        </div>
    );
};

const NoticeRow = ({ circular, onSelect }: { circular: Circular; onSelect?: () => void }) => (
    <div
        onClick={onSelect}
        className="p-2 bg-muted/10 hover:bg-muted/20 border border-border/10 hover:border-primary/20 rounded-xl cursor-pointer transition-all duration-300 shadow-sm hover:shadow-md hover:scale-[1.01]"
    >
        <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="flex p-2 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white transition-all duration-300">
                <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate" title={circular.title}>
                    {circular.title}
                </p>
            </div>
        </div>
    </div>
);

const BirthdaysContent = ({
    birthdays,
    isLoading,
    error,
}: {
    birthdays: UpcomingBirthday[];
    isLoading: boolean;
    error: unknown;
}) => {
    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-primary mb-2" />
                <p className="text-xs text-muted-foreground">Loading upcoming birthdays...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                <Cake className="h-8 w-8 text-muted-foreground/40 mb-2" />
                <p className="text-xs text-muted-foreground">Could not load birthdays.</p>
            </div>
        );
    }

    if (birthdays.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                <Cake className="h-10 w-10 text-muted-foreground/40 mb-2" />
                <p className="text-sm font-semibold text-foreground">No birthdays coming up</p>
                <p className="text-xs text-muted-foreground max-w-xs mt-1">Nobody has a birthday in the next 3 days.</p>
            </div>
        );
    }

    return (
        <div className="max-h-[350px] overflow-y-auto p-3 space-y-1">
            {birthdays.map((birthday) => (
                <div
                    key={birthday.userId}
                    className="flex items-center gap-3 p-2 bg-muted/10 border border-border/10 rounded-xl"
                >
                    <Avatar className="h-9 w-9 shrink-0">
                        {birthday.photo && <AvatarImage src={birthday.photo} alt={birthday.name} className="object-cover" />}
                        <AvatarFallback className="bg-pink-500/10 text-pink-600 dark:text-pink-400 text-xs font-semibold">
                            {getInitials(birthday.name)}
                        </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground truncate" title={birthday.name}>
                            {birthday.name}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                            {formatBirthdayDate(birthday.birthday)}
                            {birthday.teamName ? ` · ${birthday.teamName}` : ""}
                        </p>
                    </div>
                    <Badge
                        variant={birthday.isToday ? "default" : "secondary"}
                        className={birthday.isToday ? "bg-pink-500/10 text-pink-600 border-none shrink-0" : "shrink-0"}
                    >
                        {getBirthdayLabel(birthday)}
                    </Badge>
                </div>
            ))}
        </div>
    );
};

export const CircularsWidget = () => {
    const { isSuperUser } = useAuth();
    const { data: activeCirculars, isLoading: circularsLoading, error: circularsError } = useActiveCirculars();
    const {
        data: birthdays,
        isLoading: birthdaysLoading,
        error: birthdaysError,
    } = useUpcomingBirthdays(3, isSuperUser);
    const [selectedCircular, setSelectedCircular] = useState<Circular | null>(null);

    const notices = activeCirculars || [];
    const upcomingBirthdays = birthdays || [];

    const noticesBody = circularsLoading ? (
        <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary mb-2" />
            <p className="text-xs text-muted-foreground">Loading notice board announcements...</p>
        </div>
    ) : circularsError ? (
        <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
            <Bell className="h-8 w-8 text-muted-foreground/40 mb-2" />
            <p className="text-xs text-muted-foreground">Could not load notices.</p>
        </div>
    ) : (
        <NoticesContent notices={notices} onSelect={setSelectedCircular} />
    );

    return (
        <Card className="border border-border/50 shadow-xl bg-card/60 backdrop-blur-xl rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-primary/5">
            <CardHeader className="border-b border-border/40">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-primary/10 text-primary rounded-xl dark:bg-primary/20 dark:text-primary hidden lg:block">
                            <Megaphone className="h-4 w-4" />
                        </div>
                        <div className="space-y-0.5">
                            <CardTitle className="font-bold bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
                                Notice Board & Circulars
                            </CardTitle>
                            <p className="text-xs text-muted-foreground">Latest official updates and company policies</p>
                        </div>
                    </div>
                    {!isSuperUser && notices.length > 0 && (
                        <Badge variant="secondary" className="font-mono bg-primary/10 text-primary border-none rounded-full hidden lg:block">
                            {notices.length}
                        </Badge>
                    )}
                </div>
            </CardHeader>

            {isSuperUser ? (
                <Tabs defaultValue="notices" className="gap-0">
                    <div className="px-3 pt-3">
                        <TabsList className="w-full">
                            <TabsTrigger value="notices" className="gap-1.5">
                                <Megaphone className="h-3.5 w-3.5" />
                                Notices
                                {notices.length > 0 && (
                                    <span className="rounded-full bg-primary/10 px-1.5 text-[10px] font-semibold text-primary">
                                        {notices.length}
                                    </span>
                                )}
                            </TabsTrigger>
                            <TabsTrigger value="birthdays" className="gap-1.5">
                                <Cake className="h-3.5 w-3.5" />
                                Birthdays
                                {upcomingBirthdays.length > 0 && (
                                    <span className="rounded-full bg-pink-500/10 px-1.5 text-[10px] font-semibold text-pink-600">
                                        {upcomingBirthdays.length}
                                    </span>
                                )}
                            </TabsTrigger>
                        </TabsList>
                    </div>
                    <CardContent className="p-0">
                        <TabsContent value="notices" className="mt-0">
                            {noticesBody}
                        </TabsContent>
                        <TabsContent value="birthdays" className="mt-0">
                            <BirthdaysContent
                                birthdays={upcomingBirthdays}
                                isLoading={birthdaysLoading}
                                error={birthdaysError}
                            />
                        </TabsContent>
                    </CardContent>
                </Tabs>
            ) : (
                <CardContent className="p-0">{noticesBody}</CardContent>
            )}

            <CircularViewModal
                open={!!selectedCircular}
                onOpenChange={(open) => !open && setSelectedCircular(null)}
                circular={selectedCircular}
            />
        </Card>
    );
};
