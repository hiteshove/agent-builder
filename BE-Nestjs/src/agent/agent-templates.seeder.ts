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
                    prompt: "Hey, I want to build the \"Delivery Notification Agent\" AI agent",
                },
                {
                    title: "Delivery Handling Agent",
                    icon: "package-check",
                    iconBackgroundColor: "#FFF7ED",
                    prompt: "I'm looking to create a delivery handling agent that can connect to my CRM and find out all the products that have been recently ordered by my customers and then check the estimated delivery date. If there is any delay for the delivery date, they need to be notified via email, which is also provided by my customers in their user profile section. This agent should work proactively.",
                },
                {
                    title: "Crawler",
                    icon: "globe",
                    iconBackgroundColor: "#F5F3FF",
                    prompt: "Hey there, I am trying to create a website crawler that can turn all the information on a given URL into structured information that can then be used to power FAQ on a website. These websites can be multi-pages, different sections, etc. This agent should be smart enough to go through entire pages and collect all the information available and then turn them into usable knowledge.",
                },
                {
                    title: "Customer Support",
                    icon: "headset",
                    iconBackgroundColor: "#EFF6FF",
                    prompt: "Hey, I want to build the \"Customer Support\" AI agent",
                },
                {
                    title: "Outbound Cross-sell Agent",
                    icon: "target",
                    iconBackgroundColor: "#ECFEFF",
                    prompt: "I want to create an outbound cross-selling agent based on my customer's purchase history for the last six months and then tries to create an cross-sell more products to them based on what they have purchased before. This agent should be able to call them proactively on their phone (their contact number will be available in their user profile) and ask them if they are interested in buying another product, because that product is similar to what they have purchased back in the days. Please stick to a recommendation engine that we already have on the website to figure out the right cross-selling product matching their purchase history.",
                },
                {
                    title: "Content Writer",
                    icon: "file-text",
                    iconBackgroundColor: "#FFF7ED",
                    prompt: "Hey, I want to build the \"Content Writer\" AI agent",
                },
                {
                    title: "Sales Agent",
                    icon: "sparkles",
                    iconBackgroundColor: "#F5F3FF",
                    prompt: "Hey, I want to build the \"Sales Agent\" AI agent",
                },
                {
                    title: "Code Reviewer",
                    icon: "code-2",
                    iconBackgroundColor: "#F3F4F6",
                    prompt: "Hey, I want to build the \"Code Reviewer\" AI agent",
                },
                {
                    title: "Market Researcher",
                    icon: "search",
                    iconBackgroundColor: "#EEF2FF",
                    prompt: "Hey, I want to build the \"Market Researcher\" AI agent",
                },
                {
                    title: "SEO Strategist",
                    icon: "chart-line",
                    iconBackgroundColor: "#FFFBEB",
                    prompt: "Hey, I want to build the \"SEO Strategist\" AI agent",
                },
                {
                    title: "UX Auditor",
                    icon: "scan-eye",
                    iconBackgroundColor: "#FDF2F8",
                    prompt: "Hey, I want to build the \"UX Auditor\" AI agent",
                },
            ],
        });
        this.logger.log("Agent templates seeded successfully");
    }
}