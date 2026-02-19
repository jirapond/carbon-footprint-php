import { BarChart3, Users, Plus, Settings, Leaf, FileText, UserPlus, Shield, LogOut } from "lucide-react";
import { useLocation, Link } from "wouter";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { useAuth } from "@/hooks/use-auth";

const participantItems = [
  { title: "แดชบอร์ด", url: "/", icon: BarChart3 },
  { title: "ลงทะเบียน", url: "/register", icon: UserPlus },
];

const adminItems = [
  { title: "แดชบอร์ด", url: "/", icon: BarChart3 },
  { title: "ผู้เข้าร่วม", url: "/participants", icon: Users },
  { title: "เพิ่มผู้เข้าร่วม", url: "/participants/new", icon: Plus },
  { title: "กิจกรรมการปล่อย CO₂", url: "/emissions", icon: FileText },
  { title: "ตั้งค่าการประชุม", url: "/settings", icon: Settings },
  { title: "จัดการผู้ใช้", url: "/admin/users", icon: Shield },
];

export function AppSidebar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  const isAdmin = user?.role === "admin";
  const menuItems = isAdmin ? adminItems : participantItems;

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex items-center justify-center w-9 h-9 rounded-md bg-primary text-primary-foreground">
            <Leaf className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-sm leading-tight" data-testid="text-app-title">
              Carbon Footprint
            </span>
            <span className="text-xs text-muted-foreground leading-tight">
              Conference Calculator
            </span>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>
            {isAdmin ? "เมนู Admin" : "เมนูหลัก"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => {
                const isActive = location === item.url ||
                  (item.url !== "/" && location.startsWith(item.url));
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                    >
                      <Link href={item.url} data-testid={`link-${item.url.replace(/\//g, "-").slice(1) || "dashboard"}`}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-3 space-y-2">
        {user && (
          <div className="flex items-center gap-2 p-2 rounded-md bg-muted/50">
            <Avatar className="h-8 w-8">
              <AvatarFallback>
                {(user.firstName?.[0] ?? user.username?.[0] ?? "U").toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate" data-testid="text-user-name">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {isAdmin ? "Admin" : "ผู้เข้าร่วม"}
              </p>
            </div>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start"
          onClick={() => logout()}
          data-testid="button-logout"
        >
          <LogOut className="h-4 w-4 mr-1" />
          ออกจากระบบ
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
