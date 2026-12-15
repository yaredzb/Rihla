// First-visit explainer: what RIHLA is, how it works and who it serves.
import {
  ArrowRight,
  ChatText,
  Scales,
  MapPin,
  Storefront,
  Truck,
} from "@phosphor-icons/react";

const steps = [
  [
    ChatText,
    "Describe your trip",
    "Pick places to visit and add what you need: dates, a tent, water, meals. Type it, upload a list or start from a ready-made route.",
  ],
  [
    Scales,
    "Compare real options",
    "An optimizer checks every supplier and pickup town, then shows plans side by side: cheapest, quickest, most local and a balance of the three.",
  ],
  [
    MapPin,
    "Collect on your route",
    "Choose a plan and check out. Your order waits at a town on your way, or at the palm farm you are already visiting.",
  ],
] as const;

export default function HowItWorks({ demo, go }: any) {
  return (
    <section className="intro wrap" aria-labelledby="intro-title">
      <div className="intro-head">
        <small>How RIHLA works</small>
        <h2 id="intro-title">
          A trip planner where every purchase can support a local business.
        </h2>
        <p>
          Al Dhafra is Abu Dhabi’s largest and least populated region. Its
          farms, kitchens and craft families are easy to miss when everything
          comes from one supermarket. RIHLA makes local the convenient choice,
          and shows you what each choice costs.
        </p>
      </div>
      <ol className="intro-steps">
        {steps.map(([Icon, title, text], i) => (
          <li key={title}>
            <span className="intro-num">0{i + 1}</span>
            <Icon size={30} />
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <div className="intro-cta">
        <button className="btn" onClick={demo}>
          Try it with a sample trip <ArrowRight />
        </button>
        <span>Takes 30 seconds · no sign-up</span>
      </div>
      <div className="intro-roles">
        <button onClick={() => go("Business")}>
          <Storefront size={24} />
          <span>
            <b>Run a local business?</b> See your orders, stock and demand
          </span>
          <ArrowRight />
        </button>
        <button onClick={() => go("Supply")}>
          <Truck size={24} />
          <span>
            <b>Buying for a hotel or camp?</b> Get recurring local deliveries
          </span>
          <ArrowRight />
        </button>
      </div>
    </section>
  );
}
