"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarCheck, LogIn, LogOut, MessageSquare, Store, UserRound } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api";
import { initials } from "@/lib/format";
import { useData } from "@/providers/data-provider";

export function AccountMenu() {
  const { account, setAccount } = useData();
  const router = useRouter();

  async function signOut() {
    await api("community/logout", {});
    setAccount(null);
    toast.success("Signed out");
    router.push("/");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={account ? `Account menu for ${account.name}` : "Account menu"}
        className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Avatar className="size-9 border">
          <AvatarFallback className="bg-garnet text-xs font-semibold text-paper">
            {account ? initials(account.name) : <UserRound className="size-4" />}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {account ? (
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex flex-col">
                <span className="text-sm font-medium text-foreground">{account.name}</span>
                <span className="text-xs font-normal text-muted-foreground">
                  {account.role === "business" ? "Business account" : "Visitor account"}
                </span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/account" />}>
              <UserRound /> Profile & reviews
            </DropdownMenuItem>
            {account.role === "visitor" && (
              <DropdownMenuItem render={<Link href="/bookings" />}>
                <CalendarCheck /> My bookings
              </DropdownMenuItem>
            )}
            <DropdownMenuItem render={<Link href="/messages" />}>
              <MessageSquare /> Messages
            </DropdownMenuItem>
            {account.role === "business" && (
              <DropdownMenuItem render={<Link href="/business" />}>
                <Store /> Business workspace
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={signOut}>
              <LogOut /> Sign out
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                Your trip is saved in this browser. Sign in to write reviews and message businesses.
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/account" />}>
              <LogIn /> Sign in or create account
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
