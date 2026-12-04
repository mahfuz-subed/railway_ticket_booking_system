"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";

import { TrainSearchForm } from "@/components/site/train-search-form";

export function Hero() {
  const reduceMotion = useReducedMotion();

  return (
    <motion.section
      aria-labelledby="hero-title"
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="relative overflow-hidden"
    >
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14 lg:px-8 lg:py-20">
        <div className="flex flex-col gap-6">
          <h1
            id="hero-title"
            className="max-w-2xl text-3xl font-bold leading-tight tracking-tight text-rail-navy sm:text-4xl lg:text-[2.5rem]"
          >
            Find your intercity train
          </h1>
          <p className="max-w-prose text-base leading-relaxed text-rail-muted sm:text-lg">
            Enter your departure station, arrival station, and journey date to check schedules and
            available seats without an account.
          </p>
          <TrainSearchForm />
        </div>
        <div className="relative min-h-64 overflow-hidden rounded-card bg-rail-navy sm:min-h-80 lg:h-full lg:min-h-[28rem]">
          <Image
            src="https://images.pexels.com/photos/24018052/pexels-photo-24018052.jpeg?auto=compress&cs=tinysrgb&w=1600"
            alt="Bangladesh Railway train arriving at a sunny station platform"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 45vw"
            className="object-cover"
          />
          <p className="absolute inset-x-0 bottom-0 bg-rail-navy/80 px-4 py-2 text-xs text-rail-cream">
            Photo: Nirjon Nakib / Pexels
          </p>
        </div>
      </div>
    </motion.section>
  );
}
