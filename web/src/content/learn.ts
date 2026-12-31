export type LearnTopic =
  | "budgeting"
  | "emergency-savings"
  | "credit-cards"
  | "debt-management"
  | "investing-basics"
  | "goal-setting";

export type LearnSource = {
  title: string;
  publisher: string;
  url: string;
  sourceLastReviewed?: string;
};

export type LearnSection = {
  heading: string;
  paragraphs: readonly string[];
};

export type LearnArticle = {
  slug: string;
  topic: LearnTopic;
  title: string;
  summary: string;
  readingMinutes: number;
  sections: readonly LearnSection[];
  sources: readonly LearnSource[];
  editorial: {
    sourceCheckedAt: string;
    accuracySignoff: "pending" | "approved";
    signedOffBy: string | null;
    signedOffAt: string | null;
  };
};

// Editorial content stays separate from per-user financial records. Source
// checks are dated; a human reviewer must fill in the sign-off fields before
// release, so drafts cannot be mistaken for approved advice.
const sourceCheckedAt = "2026-12-24";
const draftReview = {
  sourceCheckedAt,
  accuracySignoff: "pending" as const,
  signedOffBy: null,
  signedOffAt: null,
};

export const learnArticles = [
  {
    slug: "make-a-budget-that-fits-your-life",
    topic: "budgeting",
    title: "Make a budget that fits your life",
    summary:
      "A budget is a flexible plan for the money you expect to receive, spend, and set aside during a period.",
    readingMinutes: 3,
    sections: [
      {
        heading: "Start with a clear picture",
        paragraphs: [
          "A budget, also called a spending plan, helps you compare money coming in with money going out. It is a planning tool, not a grade. Begin with take-home income you reasonably expect and the expenses you need to cover, then add goals such as saving or paying extra toward debt if they fit.",
          "Use a few months of transactions or statements to estimate costs that do not arrive every month. Tuition, annual subscriptions, gifts, car repairs, and insurance can disappear from a monthly plan if you only look at this month.",
        ],
      },
      {
        heading: "Try a small example",
        paragraphs: [
          "Suppose you expect $1,800 this month. You plan $800 for housing and utilities, $300 for food, $180 for transportation, $120 for school costs, and $200 for savings and debt payments. That leaves $200 for other costs or a buffer. The numbers are examples; your own plan should reflect your income, obligations, and priorities.",
          "If income changes from week to week, plan from a cautious estimate and check the plan as money arrives. A plan that needs adjustment is still useful: compare it with what actually happened, then update the next period rather than treating a difference as failure.",
        ],
      },
      {
        heading: "A practical next step",
        paragraphs: [
          "Pick one recent month, group your spending into a few useful categories, and compare the total with take-home income. Add any irregular costs you expect soon. If the plan does not balance, decide which numbers are estimates and which commitments are fixed before choosing what to change.",
        ],
      },
    ],
    sources: [
      {
        title: "Assess your spending",
        publisher: "Consumer Financial Protection Bureau",
        url: "https://www.consumerfinance.gov/owning-a-home/prepare/assess-your-spending/",
      },
      {
        title: "Financial Terms Glossary",
        publisher: "Consumer Financial Protection Bureau",
        url: "https://www.consumerfinance.gov/consumer-tools/educator-tools/youth-financial-education/glossary/",
      },
    ],
    editorial: draftReview,
  },
  {
    slug: "start-an-emergency-savings-buffer",
    topic: "emergency-savings",
    title: "Start an emergency savings buffer",
    summary:
      "An emergency fund is money set aside for unplanned costs, such as an urgent repair, medical bill, or gap in income.",
    readingMinutes: 3,
    sections: [
      {
        heading: "What it is for",
        paragraphs: [
          "Emergency savings can help you handle a surprise expense without immediately relying on a loan or credit card. It is different from money planned for a known bill: an annual insurance payment may be irregular, but it is not unexpected once you know it is coming.",
          "There is no single target that fits everyone. Think about the unexpected costs you have faced, how steady your income is, and what resources you could use. A small reserve can still be useful while you work toward a larger amount that makes sense for you.",
        ],
      },
      {
        heading: "Make the first step manageable",
        paragraphs: [
          "Choose a starting amount and a rhythm that works with your cash flow. For example, setting aside $15 each week would add $780 over a year if you can keep that pace. The example is arithmetic, not a required target; a smaller or occasional amount is still progress toward a buffer.",
          "Keep the money somewhere you can reach when it is needed and where it is reasonably protected. If you use a deposit account, check whether the institution and account are covered by federal deposit insurance and understand the applicable limits. Cash can be accessible, but it can also be lost, stolen, or damaged.",
        ],
      },
      {
        heading: "If you need to use it",
        paragraphs: [
          "Use your own definition of an emergency or unplanned expense and try to apply it consistently. If you draw down the fund, that is what it is there for. When your situation allows, you can rebuild it over time and adjust the target as your expenses or income change.",
        ],
      },
    ],
    sources: [
      {
        title: "An essential guide to building an emergency fund",
        publisher: "Consumer Financial Protection Bureau",
        url: "https://www.consumerfinance.gov/an-essential-guide-to-building-an-emergency-fund/",
      },
      {
        title: "What is Risk?",
        publisher: "U.S. Securities and Exchange Commission, Investor.gov",
        url: "https://www.investor.gov/introduction-investing/investing-basics/what-risk",
      },
    ],
    editorial: draftReview,
  },
  {
    slug: "understand-how-credit-cards-work",
    topic: "credit-cards",
    title: "Understand how credit cards work",
    summary:
      "A credit card lets you borrow for purchases up to an approved limit; the statement explains what is due and when.",
    readingMinutes: 4,
    sections: [
      {
        heading: "Know the key numbers",
        paragraphs: [
          "The statement balance is the amount shown for a billing cycle. The minimum payment is the smallest amount the issuer requires by the due date for that cycle. Paying only the minimum can keep an account from being treated as unpaid for that bill, but it usually leaves some balance to carry and may mean more interest and a longer payoff time.",
          "APR means annual percentage rate: the yearly rate used to describe the cost of borrowing. Your agreement and statement may show different APRs for purchases, cash advances, or balance transfers, plus fees. Read the terms for your card because details vary by product.",
        ],
      },
      {
        heading: "Grace periods and interest",
        paragraphs: [
          "A grace period is time between the end of a billing cycle and the payment due date when interest may not be charged on purchases. Issuers are not required to offer one, and it may depend on whether you carried a balance. Cash advances often work differently. Check your card agreement rather than assuming every transaction has the same terms.",
          "When you can, paying the full statement balance by the due date can avoid purchase interest on cards that offer a grace period. If that is not possible, review the minimum due and contact the issuer early if you expect trouble paying.",
        ],
      },
      {
        heading: "Use the statement as a check-in",
        paragraphs: [
          "Review purchases, fees, the due date, and the minimum payment each cycle. A card payment pays down what you borrowed; buying with the card is not extra income. If a charge looks unfamiliar, use the issuer's process to ask about it.",
        ],
      },
    ],
    sources: [
      {
        title: "What is a grace period for a credit card?",
        publisher: "Consumer Financial Protection Bureau",
        url: "https://www.consumerfinance.gov/ask-cfpb/what-is-a-grace-period-for-a-credit-card-en-47/",
        sourceLastReviewed: "2026-11-25",
      },
      {
        title: "Credit card contract definitions",
        publisher: "Consumer Financial Protection Bureau",
        url: "https://www.consumerfinance.gov/data-research/credit-card-data/know-you-owe-credit-cards/credit-card-contract-definitions/",
      },
      {
        title: "What should I do if I can't pay my credit card bills?",
        publisher: "Consumer Financial Protection Bureau",
        url: "https://www.consumerfinance.gov/ask-cfpb/what-should-i-do-if-i-cant-pay-my-credit-card-bills-en-1697/",
        sourceLastReviewed: "2026-09-02",
      },
    ],
    editorial: draftReview,
  },
  {
    slug: "make-a-debt-payoff-plan",
    topic: "debt-management",
    title: "Make a debt payoff plan you can review",
    summary:
      "A clear list of balances, rates, minimums, and due dates can help you compare repayment approaches and contact creditors early.",
    readingMinutes: 4,
    sections: [
      {
        heading: "Build a complete list",
        paragraphs: [
          "For each debt, record the current balance, interest rate, minimum payment, and due date from a recent statement. Include credit cards, student or personal loans, and other obligations that apply to you. This list helps you see the full set of commitments and avoid missing a payment date.",
          "If you can, plan for at least the required minimum on each debt, then decide whether extra repayment fits after essential expenses and a workable cash buffer. If minimums are out of reach, contact the creditor or servicer promptly and ask what options are available. Keep notes about any proposed change and get terms in writing.",
        ],
      },
      {
        heading: "Compare two common methods",
        paragraphs: [
          "The highest-rate method directs extra money to the debt with the highest interest rate while minimums continue on the others. All else equal, this can reduce interest cost. The smallest-balance method directs extra money to the smallest debt first, which can create a quicker visible milestone. Either way, keep required payments and due dates in view.",
          "Example: if you have $40 extra after planned bills, you might add it to one selected balance while keeping minimums on the rest. The right amount and priority depend on your actual terms, cash flow, and any urgent consequences such as a past-due essential bill.",
        ],
      },
      {
        heading: "Watch for costly promises",
        paragraphs: [
          "Nonprofit credit counseling organizations may help you review a budget and debt options; ask about fees and services before enrolling. Be cautious with companies that guarantee to erase debt, tell you to stop communicating with creditors, or ask for fees before settling a debt. Compare any offer with the creditor's written terms.",
        ],
      },
    ],
    sources: [
      {
        title: "How to reduce your debt",
        publisher: "Consumer Financial Protection Bureau",
        url: "https://www.consumerfinance.gov/archive/blog/how-reduce-your-debt/",
      },
      {
        title: "What should I do if I can't pay my credit card bills?",
        publisher: "Consumer Financial Protection Bureau",
        url: "https://www.consumerfinance.gov/ask-cfpb/what-should-i-do-if-i-cant-pay-my-credit-card-bills-en-1697/",
        sourceLastReviewed: "2026-09-02",
      },
    ],
    editorial: draftReview,
  },
  {
    slug: "investing-basics-risk-time-and-diversification",
    topic: "investing-basics",
    title: "Investing basics: risk, time, and diversification",
    summary:
      "Investing means buying assets with uncertain future returns; time horizon and risk help explain why investments can rise or fall.",
    readingMinutes: 4,
    sections: [
      {
        heading: "Saving and investing serve different needs",
        paragraphs: [
          "Saving usually means keeping money in a place designed for access and stability, often for short-term plans or unexpected costs. Investing means buying assets such as stocks or bonds in hopes of a return over time. Investments can lose value, so money you may need soon can be exposed to a bad time to sell.",
          "An investment's return can come from a price change, interest, or dividends. No return is guaranteed. The amount of time before you need the money, your ability to handle losses, and the product's costs all matter when comparing choices.",
        ],
      },
      {
        heading: "Understand diversification",
        paragraphs: [
          "Diversification means spreading investments across different assets instead of relying on one company or one kind of investment. It can reduce the effect of one holding doing poorly, but it cannot prevent losses when markets fall broadly. A fund can hold many investments, though its contents, fees, and risks still deserve review.",
          "Compound growth is when returns can earn returns over time. It can help an investment grow, but it also works in reverse when debt interest compounds. An illustration of compound growth is not a promise about what an investment will earn.",
        ],
      },
      {
        heading: "Learn before choosing a product",
        paragraphs: [
          "Start by naming the goal and when you expect to use the money. Learn what a product owns, what it costs, how easily you can access the money, and what could make its value fall. This overview is general education, not an individualized investment recommendation or a guarantee of results.",
        ],
      },
    ],
    sources: [
      {
        title: "Introduction to Investing",
        publisher: "U.S. Securities and Exchange Commission, Investor.gov",
        url: "https://www.investor.gov/introduction-investing",
      },
      {
        title: "Asset Allocation and Diversification",
        publisher: "U.S. Securities and Exchange Commission, Investor.gov",
        url: "https://www.investor.gov/introduction-investing/getting-started/asset-allocation",
      },
      {
        title: "What is Risk?",
        publisher: "U.S. Securities and Exchange Commission, Investor.gov",
        url: "https://www.investor.gov/introduction-investing/investing-basics/what-risk",
      },
    ],
    editorial: draftReview,
  },
  {
    slug: "turn-a-goal-into-a-savings-plan",
    topic: "goal-setting",
    title: "Turn a goal into a savings plan",
    summary:
      "A purpose, target amount, and time frame can turn a broad idea into a plan you can revisit and adjust.",
    readingMinutes: 3,
    sections: [
      {
        heading: "Give the goal a shape",
        paragraphs: [
          "Start with what you are saving for and a rough cost. Then choose a date that matters to you, if there is one. For a $480 goal over 16 weekly paychecks, dividing $480 by 16 gives a starting plan of $30 per paycheck. If that amount does not fit, you can extend the timeline, change the target, or save what is workable for now.",
          "A goal can be short-term, such as replacing a laptop, or longer-term, such as education. Keep emergency savings distinct from money for a planned purchase so one goal does not quietly erase the other. Some goals have uncertain costs; note the estimate and revisit it as you learn more.",
        ],
      },
      {
        heading: "Make progress visible",
        paragraphs: [
          "Choose a place to track contributions and check progress on a schedule that suits you. If you miss a contribution, update the plan rather than treating the goal as ruined. A budget can show whether your planned contribution fits alongside bills and spending, and a reminder or automatic transfer may help if it is safe for your cash flow.",
        ],
      },
      {
        heading: "Keep the plan flexible",
        paragraphs: [
          "Life, income, and prices change. Review the target and timing when circumstances change, and decide whether the goal still matters as much as before. The plan is a tool for making tradeoffs visible; it does not require you to move money or to keep the same priority forever.",
        ],
      },
    ],
    sources: [
      {
        title: "Your Money, Your Goals: A financial empowerment toolkit",
        publisher: "Consumer Financial Protection Bureau",
        url: "https://www.consumerfinance.gov/consumer-tools/educator-tools/your-money-your-goals/",
      },
      {
        title: "Savings Plan Tool",
        publisher: "Consumer Financial Protection Bureau",
        url: "https://files-prod.consumerfinance.gov/f/documents/cfpb_your-money-your-goals_savings_plan_tool_2018-11_ADA.pdf",
      },
      {
        title: "Financial Terms Glossary",
        publisher: "Consumer Financial Protection Bureau",
        url: "https://www.consumerfinance.gov/consumer-tools/educator-tools/youth-financial-education/glossary/",
      },
    ],
    editorial: draftReview,
  },
] as const satisfies readonly LearnArticle[];

export const learnArticlesBySlug = Object.fromEntries(
  learnArticles.map((article) => [article.slug, article]),
) as Record<(typeof learnArticles)[number]["slug"], (typeof learnArticles)[number]>;
