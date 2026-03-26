import { Injectable, OnModuleInit } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { Logger } from "@nestjs/common";

@Injectable()
export class AgentTemplatesSeeder implements OnModuleInit {
    private readonly logger = new Logger(AgentTemplatesSeeder.name);
    constructor(private readonly prisma: PrismaService) { }

    async onModuleInit() {
        const existingCount = await (this.prisma as any).agentTemplate.count();
        if (existingCount > 0) {
            return;
        }

        await (this.prisma as any).agentTemplate.createMany({
            data: [
                {
                    title: "Delivery Notification Agent",
                    icon: "truck",
                    iconBackgroundColor: "#ECFDF3",
                    prompt: "Notify customers about order confirmation, dispatch, ETA updates, and delivery completion.",
                },
                {
                    title: "Delivery Handling Agent",
                    icon: "package-check",
                    iconBackgroundColor: "#FFF7ED",
                    prompt: "Handle delivery exceptions such as delays, failed attempts, and address verification workflows.",
                },
                {
                    title: "Crawler",
                    icon: "globe",
                    iconBackgroundColor: "#F5F3FF",
                    prompt: "Crawl allowed web pages and collect structured information for downstream processing.",
                },
                {
                    title: "Customer Support",
                    icon: "headset",
                    iconBackgroundColor: "#EFF6FF",
                    prompt: "Answer customer queries, triage issues, and escalate to human support when needed.",
                },
                {
                    title: "Outbound Cross-sell Agent",
                    icon: "target",
                    iconBackgroundColor: "#ECFEFF",
                    prompt: "Identify cross-sell opportunities and send personalized outbound recommendations.",
                },
                {
                    title: "Content Writer",
                    icon: "file-text",
                    iconBackgroundColor: "#FFF7ED",
                    prompt: "Generate blogs, product copy, and campaign content aligned with your brand voice.",
                },
                {
                    title: "Sales Agent",
                    icon: "sparkles",
                    iconBackgroundColor: "#F5F3FF",
                    prompt: "Qualify leads, respond to objections, and guide prospects toward conversion.",
                },
                {
                    title: "Code Reviewer",
                    icon: "code-2",
                    iconBackgroundColor: "#F3F4F6",
                    prompt: "Review code changes for bugs, regressions, and maintainability concerns.",
                },
                {
                    title: "Market Researcher",
                    icon: "search",
                    iconBackgroundColor: "#EEF2FF",
                    prompt: "Research competitors, trends, and customer signals to produce actionable insights.",
                },
                {
                    title: "SEO Strategist",
                    icon: "chart-line",
                    iconBackgroundColor: "#FFFBEB",
                    prompt: "Plan keyword strategy, content clusters, and on-page optimizations for organic growth.",
                },
                {
                    title: "UX Auditor",
                    icon: "scan-eye",
                    iconBackgroundColor: "#FDF2F8",
                    prompt: "Audit UX flows, identify friction points, and suggest measurable usability improvements.",
                },
            ],
        });
        this.logger.log("Agent templates seeded successfully");
    }
}