import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RegistrationForm } from "@/components/RegistrationForm";
import { Briefcase, Users, Shield, ArrowRight } from "lucide-react";

const Index = () => {
  const [showForm, setShowForm] = useState(false);

  if (showForm) {
    return <RegistrationForm onBack={() => setShowForm(false)} />;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 backdrop-blur-sm bg-background/80 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-hero flex items-center justify-center">
              <Briefcase className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground">Linked Jobs</span>
          </div>
          <Button variant="ghost" onClick={() => window.location.href = '/admin'}>
            Admin
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 md:py-32">
        <div className="max-w-4xl mx-auto text-center space-y-8 animate-fade-up">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium">
            <Shield className="w-4 h-4" />
            Plateforme de confiance pour les familles
          </div>
          
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold text-foreground leading-tight">
            Trouvez votre emploi
            <span className="text-gradient block">idéal dès aujourd'hui</span>
          </h1>
          
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Babysitters et aides ménagères, inscrivez-vous sur Linked Jobs et connectez-vous 
            avec des familles de confiance dans votre ville.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Button variant="hero" size="xl" onClick={() => setShowForm(true)}>
              S'inscrire maintenant
              <ArrowRight className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-20">
        <div className="grid md:grid-cols-3 gap-8">
          <FeatureCard
            icon={<Users className="w-8 h-8" />}
            title="Babysitter"
            description="Prenez soin des enfants en étant à demeure ou en venant selon vos disponibilités."
          />
          <FeatureCard
            icon={<Briefcase className="w-8 h-8" />}
            title="Aide Ménagère"
            description="Offrez vos services d'entretien domestique aux familles de votre quartier."
          />
          <FeatureCard
            icon={<Shield className="w-8 h-8" />}
            title="Sécurisé"
            description="Vos informations sont protégées et visibles uniquement par les employeurs vérifiés."
          />
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-8">
        <div className="container mx-auto px-4 text-center text-muted-foreground text-sm">
          © 2026 Linked Jobs. Tous droits réservés.
        </div>
      </footer>
    </div>
  );
};

const FeatureCard = ({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) => (
  <div className="group p-8 rounded-2xl bg-card border border-border/50 hover:border-primary/30 hover:shadow-xl transition-all duration-300 animate-scale-in">
    <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-6 group-hover:scale-110 transition-transform">
      {icon}
    </div>
    <h3 className="text-xl font-bold text-foreground mb-3">{title}</h3>
    <p className="text-muted-foreground">{description}</p>
  </div>
);

export default Index;
