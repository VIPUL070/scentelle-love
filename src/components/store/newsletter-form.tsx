"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { subscribeToNewsletter } from "@/app/actions/newsletter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { newsletterSchema, type NewsletterInput } from "@/lib/validations/newsletter";

export function NewsletterForm() {
  const [isPending, startTransition] = useTransition();
  const [subscribed, setSubscribed] = useState(false);

  const form = useForm<NewsletterInput>({
    resolver: zodResolver(newsletterSchema),
    defaultValues: { email: "", company: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await subscribeToNewsletter(values);
      if (!result.success) {
        form.setError("email", { message: result.error });
        return;
      }
      setSubscribed(true);
      form.reset();
      toast.success("You're on the list.");
    });
  });

  if (subscribed) {
    return (
      <p role="status" className="text-sm leading-relaxed text-candle-canvas/80">
        Thanks, you're subscribed. We'll only email when there's something new.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="relative">
      <label htmlFor="newsletter-email" className="sr-only">
        Email address
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          id="newsletter-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="Your email address"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "newsletter-error" : undefined}
          className="border-candle-canvas/25 bg-transparent text-candle-canvas placeholder:text-candle-canvas/50 hover:border-candle-canvas/50 focus-visible:border-candle-accent"
          {...form.register("email")}
        />
        <Button type="submit" variant="invert" loading={isPending} className="sm:shrink-0">
          Subscribe
        </Button>
      </div>

      {/* Honeypot: invisible to people and assistive tech, tempting to bots. */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
        {...form.register("company")}
      />

      {errors.email ? (
        <p id="newsletter-error" role="alert" className="mt-2 text-sm text-[#F0B8AE]">
          {errors.email.message}
        </p>
      ) : null}
    </form>
  );
}
