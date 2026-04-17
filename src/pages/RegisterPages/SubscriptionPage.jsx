import React from "react";
import { useNavigate } from "react-router-dom";

const plans = [
  {
    id: "monthly",
    name: "Monthly Plan",
    price: 99,
    period: "1 Month",
    description:
      "Perfect for new PG owners. List your PG and start getting enquiries instantly.",
    highlight: false,
  },
  {
    id: "quarterly",
    name: "Quarterly Plan",
    price: 199,
    period: "3 Months",
    description:
      "Good savings! Get priority support + better ranking for 3 months.",
    highlight: false,
  },
  {
    id: "halfyearly",
    name: "Half-Yearly Plan",
    price: 299,
    period: "6 Months",
    description:
      "Best for growing PG owners. Longer validity and higher visibility.",
    highlight: false,
  },
  {
    id: "yearly",
    name: "Yearly Plan",
    price: 499,
    period: "12 Months",
    description:
      "Most popular! Full access, unlimited listing, and top ranking for a full year.",
    highlight: true,
  },
];

const SubscriptionPage = () => {
  const navigate = useNavigate();

  const selectPlan = (planId) => {
    navigate(`/owner-register?plan=${planId}`);
  };

  return (
    <div
      className="
        min-h-screen 
        flex 
        flex-col 
        justify-center   /* ✅ Vertical Center */
        items-center 
        bg-gray-100 
        px-3 py-8
      "
    >
      <div className="w-full max-w-7xl bg-white rounded-3xl shadow-xl p-4 sm:p-6 md:p-8 border border-gray-300">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-gray-900">
            Owner Subscription Plans
          </h1>

          <p className="mt-3 text-gray-600 text-xs sm:text-sm md:text-base max-w-2xl mx-auto">
            Choose a subscription package to list your PG and receive tenant
            leads.{" "}
            <span className="font-medium">
              Tenants always pay directly to your UPI — no commission.
            </span>
          </p>
        </div>

        {/* Horizontal row of cards */}
        <div
          className="
            flex 
            flex-row 
            gap-5 
            overflow-x-auto 
            w-full 
            pb-4
            scrollbar-thin           /* ✅ Show scrollbar */
            scrollbar-thumb-gray-400 
            scrollbar-track-gray-200
          "
        >
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`
                flex flex-col
                min-w-[250px] sm:min-w-[270px] md:min-w-[300px]
                max-w-[320px]
                p-4 sm:p-5 md:p-6
                rounded-2xl
                border 
                shadow-md 
                transition-all
                hover:shadow-xl

                ${
                  plan.highlight
                    ? "border-gray-900 bg-gray-900 text-white"
                    : "border-gray-300 bg-white text-gray-900"
                }
              `}
            >
              <h2
                className={`
                  text-lg sm:text-xl md:text-2xl 
                  font-bold text-center
                  ${plan.highlight ? "text-white" : "text-gray-800"}
                `}
              >
                {plan.name}
              </h2>

              <p
                className={`
                  text-2xl sm:text-3xl md:text-4xl 
                  font-extrabold text-center mt-2
                  ${plan.highlight ? "text-white" : "text-gray-900"}
                `}
              >
                ₹{plan.price}
                <span className="text-xs sm:text-sm md:text-base ml-1 font-medium">
                  / {plan.period}
                </span>
              </p>

              <p
                className={`
                  text-center mt-3 
                  text-xs sm:text-sm md:text-base
                  ${plan.highlight ? "text-gray-300" : "text-gray-700"}
                `}
              >
                {plan.description}
              </p>

              <button
                onClick={() => selectPlan(plan.id)}
                className={`
                  mt-5 w-full py-2 sm:py-3 rounded-xl
                  text-xs sm:text-sm md:text-base 
                  font-semibold transition-all
                  
                  ${
                    plan.highlight
                      ? "bg-white text-gray-900 hover:bg-gray-200"
                      : "bg-gray-900 text-white hover:bg-gray-700"
                  }
                `}
              >
                Choose Plan
              </button>
            </div>
          ))}
        </div>

        {/* Footer */}
        <p className="mt-10 text-center text-gray-500 text-xs sm:text-sm md:text-base">
          Subscription is required to activate and use your Owner Account.
        </p>
      </div>
    </div>
  );
};

export default SubscriptionPage;
