import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import { Layout } from "@/components/layout";
import { Link } from "react-router-dom";
import {
  MessageSquare,
  Volume2,
  Languages,
  Globe2,
  PlayCircle,
} from "lucide-react";

export default function Index() {
  return (
    <Layout>
      {/* Hero Section */}
      <section className="py-24 lg:py-36">
        <div className="container mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border bg-background/60 px-3 py-1 text-xs text-muted-foreground mb-4 shadow-sm">
            Next‑gen multilingual assistant
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 bg-clip-text text-transparent bg-gradient-to-b from-primary to-foreground">
            Universal Bot
          </h1>
          <p className="text-lg md:text-2xl text-muted-foreground mb-10 max-w-3xl mx-auto">
            Breaking barriers with AI chat, instant translation, and natural text‑to‑speech — now with plant/soil analysis from images.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/chatbot">
              <Button size="lg" className="px-8 py-3 text-lg rounded-full">
                Launch Chatbot
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline" className="px-8 py-3 text-lg rounded-full">
                Sign in
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Powerful Features
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Discover the cutting-edge capabilities that make Universal Bot
              your perfect communication companion
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Text to Speech */}
            <Card className="text-center bg-background/60 backdrop-blur border-border/60 hover:shadow-xl hover:-translate-y-0.5 transition-all">
              <CardHeader>
                <div className="mx-auto mb-4 w-12 h-12 bg-primary/15 rounded-2xl flex items-center justify-center shadow-inner">
                  <Volume2 className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Text-to-Speech</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Natural voices in many languages with TTS proxy for reliability.
                </CardDescription>
              </CardContent>
            </Card>

            {/* Translation */}
            <Card className="text-center bg-background/60 backdrop-blur border-border/60 hover:shadow-xl hover:-translate-y-0.5 transition-all">
              <CardHeader>
                <div className="mx-auto mb-4 w-12 h-12 bg-primary/15 rounded-2xl flex items-center justify-center shadow-inner">
                  <Languages className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Translation</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Instant, accurate translation across 100+ languages.
                </CardDescription>
              </CardContent>
            </Card>

            {/* Conversational AI */}
            <Card className="text-center bg-background/60 backdrop-blur border-border/60 hover:shadow-xl hover:-translate-y-0.5 transition-all">
              <CardHeader>
                <div className="mx-auto mb-4 w-12 h-12 bg-primary/15 rounded-2xl flex items-center justify-center shadow-inner">
                  <MessageSquare className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Conversational AI</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Fast Gemini responses with graceful fallback if offline.
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Interactive Demo Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">See it in action</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Quick previews of the core experiences.
            </p>
          </div>
          <Tabs defaultValue="chat" className="max-w-4xl mx-auto">
            <TabsList className="grid grid-cols-3 w-full rounded-full bg-background/60">
              <TabsTrigger value="chat" className="flex items-center gap-2 rounded-full">
                <MessageSquare className="h-4 w-4" /> Chat
              </TabsTrigger>
              <TabsTrigger value="translate" className="flex items-center gap-2 rounded-full">
                <Globe2 className="h-4 w-4" /> Translate
              </TabsTrigger>
              <TabsTrigger value="tts" className="flex items-center gap-2 rounded-full">
                <PlayCircle className="h-4 w-4" /> TTS
              </TabsTrigger>
            </TabsList>
            <TabsContent value="chat">
              <Card className="bg-background/60 backdrop-blur">
                <CardHeader>
                  <CardTitle>Conversational AI</CardTitle>
                  <CardDescription>Natural, contextual chat</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl border px-3 py-2 bg-muted/40">Hi! How can I help?</div>
                    <div className="rounded-xl border px-3 py-2">Translate "Hello" to Spanish</div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="translate">
              <Card className="bg-background/60 backdrop-blur">
                <CardHeader>
                  <CardTitle>Instant Translation</CardTitle>
                  <CardDescription>100+ languages supported</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded-xl border p-3">Hello, how are you?</div>
                    <div className="rounded-xl border p-3 bg-primary/10">Hola, ¿cómo estás?</div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="tts">
              <Card className="bg-background/60 backdrop-blur">
                <CardHeader>
                  <CardTitle>Text to Speech</CardTitle>
                  <CardDescription>Listen to lifelike voices</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <Button className="gap-2 rounded-full">
                      <PlayCircle className="h-4 w-4" /> Play Sample
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">FAQ</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Answers to common questions.
            </p>
          </div>
          <div className="max-w-3xl mx-auto bg-background/60 backdrop-blur rounded-2xl border p-4 md:p-6">
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="item-1">
                <AccordionTrigger>Is my data private and secure?</AccordionTrigger>
                <AccordionContent>
                  Yes. We never sell your data and follow strict security practices. You control what is stored.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="item-2">
                <AccordionTrigger>Which languages are supported?</AccordionTrigger>
                <AccordionContent>
                  We support 100+ languages for translation and voice. More are added continuously.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </section>
    </Layout>
  );
}
