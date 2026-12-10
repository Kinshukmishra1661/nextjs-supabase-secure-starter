"use client";
import { useActionState } from "react";
import { signIn, signUp, type LoginState } from "./actions";

export default function LoginPage() {
  const [inState, inAction, inPending] = useActionState<LoginState, FormData>(signIn, {});
  const [upState, upAction, upPending] = useActionState<LoginState, FormData>(signUp, {});
  return (
    <>
      <h1>Sign in</h1>
      <form action={inAction}>
        <input name="email" type="email" placeholder="Email" required autoComplete="email" />
        <input name="password" type="password" placeholder="Password" required minLength={8} autoComplete="current-password" />
        <button disabled={inPending}>Sign in</button>
      </form>
      {inState.error && <p className="error">{inState.error}</p>}
      <h2>New here?</h2>
      <form action={upAction}>
        <input name="email" type="email" placeholder="Email" required autoComplete="email" />
        <input name="password" type="password" placeholder="Password (8+ characters)" required minLength={8} autoComplete="new-password" />
        <button disabled={upPending}>Create account</button>
      </form>
      {upState.error && <p>{upState.error}</p>}
    </>
  );
}
