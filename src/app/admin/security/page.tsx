"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { QRCodeSVG } from "qrcode.react";
import { Loader2, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  beginTwoFactor,
  disableTwoFactor,
  enableTwoFactor,
  getTwoFactorEnabled,
  type TwoFactorSetup,
} from "@/services/twoFactorService";
import type { ApiError } from "@/types/api";

const STATUS_KEY = ["admin", "two-factor"];

export default function AdminSecurityPage() {
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: STATUS_KEY, queryFn: getTwoFactorEnabled });

  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      setPassword("");
      setCode("");
    } catch (err) {
      setError(
        (isAxiosError<ApiError>(err) && err.response?.data?.message) ||
          "That did not work. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  const begin = () => run(async () => setSetup(await beginTwoFactor(password)));
  const enable = () =>
    run(async () => {
      setRecoveryCodes(await enableTwoFactor(code));
      setSetup(null);
      queryClient.setQueryData(STATUS_KEY, true);
    });
  const disable = () =>
    run(async () => {
      await disableTwoFactor(password, code);
      queryClient.setQueryData(STATUS_KEY, false);
    });

  const passwordField = (
    <div className="space-y-1.5">
      <Label htmlFor="tf-password">Your current password</Label>
      <Input
        id="tf-password"
        type="password"
        autoComplete="current-password"
        value={password}
        disabled={busy}
        onChange={(event) => setPassword(event.target.value)}
      />
    </div>
  );
  const codeField = (label: string) => (
    <div className="space-y-1.5">
      <Label htmlFor="tf-code">{label}</Label>
      <Input
        id="tf-code"
        autoComplete="one-time-code"
        value={code}
        disabled={busy}
        onChange={(event) => setCode(event.target.value)}
      />
    </div>
  );
  const submit = (label: string, ready: boolean) => (
    <Button type="submit" className="w-full gap-2 sm:w-auto" disabled={busy || !ready}>
      {busy && <Loader2 className="size-4 animate-spin" />}
      {label}
    </Button>
  );

  return (
    <div className="max-w-xl space-y-4 p-4 sm:p-6">
      <h1 className="font-heading text-2xl font-bold">Security</h1>

      <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
        <div>
          <h2 className="font-semibold">Two-step sign-in</h2>
          <p className="text-sm text-muted-foreground">
            After your password, you enter a code from an authenticator app such as Google Authenticator.
            Someone who only has your password cannot get in.
          </p>
        </div>

        {status.isPending && <p className="text-sm text-muted-foreground">Loading…</p>}
        {status.isError && (
          <p role="alert" className="text-sm text-destructive">
            Could not check whether two-step sign-in is on. Please reload the page.
          </p>
        )}

        {recoveryCodes ? (
          <div className="space-y-3">
            <p className="flex items-center gap-2 text-sm font-medium">
              <ShieldCheck className="size-4 text-success" /> Two-step sign-in is on.
            </p>
            <p className="text-sm">
              Save these recovery codes somewhere other than your phone. Each one works once if you lose your
              phone. They will not be shown again.
            </p>
            <ul className="grid grid-cols-1 gap-2 rounded-lg border bg-muted/40 p-3 font-mono text-sm sm:grid-cols-2">
              {recoveryCodes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <Button onClick={() => setRecoveryCodes(null)}>I have saved them</Button>
          </div>
        ) : setup ? (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void enable();
            }}
          >
            <p className="text-sm">
              Scan this with your authenticator app. On this phone,{" "}
              <a href={setup.otpauthUri} className="font-medium text-primary underline underline-offset-2">
                open it in the app
              </a>
              .
            </p>
            <div className="w-fit rounded-lg bg-white p-3">
              <QRCodeSVG value={setup.otpauthUri} size={180} title="Authenticator setup code" />
            </div>
            <p className="text-sm text-muted-foreground">
              Or type this key: <span className="break-all font-mono text-foreground">{setup.secret}</span>
            </p>
            {codeField("6-digit code from the app")}
            {submit("Turn on", code.trim().length >= 6)}
          </form>
        ) : status.data === true ? (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void disable();
            }}
          >
            <p className="flex items-center gap-2 text-sm font-medium">
              <ShieldCheck className="size-4 text-success" /> Two-step sign-in is on.
            </p>
            <p className="text-sm text-muted-foreground">
              Changing phones? Turn it off here, then set it up again on the new phone.
            </p>
            {passwordField}
            {codeField("Code from the app, or a recovery code")}
            {submit("Turn off", Boolean(password && code.trim()))}
          </form>
        ) : status.data === false ? (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void begin();
            }}
          >
            {passwordField}
            {submit("Set up", Boolean(password))}
          </form>
        ) : null}

        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
