import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { Search, Eye, Download, LogOut, Briefcase, ArrowLeft, Users, Trash2, Pencil, FileText, Image } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Session, User } from "@supabase/supabase-js";
import { jsPDF } from "jspdf";

interface Registration {
  id: string;
  picture_url: string;
  full_name: string;
  id_card_number: string;
  phone_number: string;
  city: string;
  neighborhood: string;
  job_type: "babysitter" | "house_help";
  work_mode: "staying" | "coming";
  created_at: string;
}

const Admin = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRegistration, setSelectedRegistration] = useState<Registration | null>(null);
  const [editingRegistration, setEditingRegistration] = useState<Registration | null>(null);
  const [deletingRegistration, setDeletingRegistration] = useState<Registration | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setIsLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      fetchRegistrations();
    }
  }, [user]);

  const fetchRegistrations = async () => {
    const { data, error } = await supabase
      .from('registrations')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast({
        title: "Erreur",
        description: "Impossible de charger les inscriptions.",
        variant: "destructive",
      });
    } else {
      setRegistrations(data || []);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/admin');
  };

  const handleDelete = async () => {
    if (!deletingRegistration) return;
    
    setIsDeleting(true);
    try {
      const { error } = await supabase
        .from('registrations')
        .delete()
        .eq('id', deletingRegistration.id);

      if (error) throw error;

      setRegistrations(prev => prev.filter(r => r.id !== deletingRegistration.id));
      toast({
        title: "Supprimé",
        description: "L'inscription a été supprimée avec succès.",
      });
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Impossible de supprimer l'inscription.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
      setDeletingRegistration(null);
    }
  };

  const handleUpdate = async () => {
    if (!editingRegistration) return;
    
    setIsUpdating(true);
    try {
      const { error } = await supabase
        .from('registrations')
        .update({
          full_name: editingRegistration.full_name,
          phone_number: editingRegistration.phone_number,
          city: editingRegistration.city,
          neighborhood: editingRegistration.neighborhood,
          job_type: editingRegistration.job_type,
          work_mode: editingRegistration.work_mode,
        })
        .eq('id', editingRegistration.id);

      if (error) throw error;

      setRegistrations(prev => 
        prev.map(r => r.id === editingRegistration.id ? editingRegistration : r)
      );
      toast({
        title: "Modifié",
        description: "L'inscription a été modifiée avec succès.",
      });
      setEditingRegistration(null);
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Impossible de modifier l'inscription.",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const downloadPDF = (registration: Registration) => {
    const doc = new jsPDF();
    
    doc.setFontSize(20);
    doc.setTextColor(23, 128, 115);
    doc.text("Linked Jobs", 20, 20);
    
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text("Fiche d'inscription", 20, 35);
    
    doc.setFontSize(12);
    doc.text(`Nom complet: ${registration.full_name}`, 20, 55);
    doc.text(`Téléphone: ${registration.phone_number}`, 20, 65);
    doc.text(`Ville: ${registration.city}`, 20, 75);
    doc.text(`Quartier: ${registration.neighborhood}`, 20, 85);
    doc.text(`Type de service: ${registration.job_type === 'babysitter' ? 'Babysitter' : 'Aide Ménagère'}`, 20, 95);
    doc.text(`Mode de travail: ${registration.work_mode === 'staying' ? 'À demeure' : 'Venant'}`, 20, 105);
    doc.text(`Date d'inscription: ${new Date(registration.created_at).toLocaleDateString('fr-FR')}`, 20, 115);
    
    doc.save(`${registration.full_name.replace(/\s+/g, '_')}_linked_jobs.pdf`);
  };

  const isImageUrl = (url: string) => {
    return /\.(jpg|jpeg|png|gif|webp)$/i.test(url);
  };

  const filteredRegistrations = registrations.filter(r =>
    r.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.neighborhood.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Chargement...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginForm />;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-hero flex items-center justify-center">
                <Briefcase className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-foreground">Administration</span>
            </div>
          </div>
          <Button variant="outline" onClick={handleLogout} className="gap-2">
            <LogOut className="w-4 h-4" />
            Déconnexion
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Users className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{registrations.length}</p>
                  <p className="text-sm text-muted-foreground">Inscriptions totales</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center">
                  <Users className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">
                    {registrations.filter(r => r.job_type === 'babysitter').length}
                  </p>
                  <p className="text-sm text-muted-foreground">Babysitters</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center">
                  <Briefcase className="w-6 h-6 text-secondary-foreground" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">
                    {registrations.filter(r => r.job_type === 'house_help').length}
                  </p>
                  <p className="text-sm text-muted-foreground">Aides Ménagères</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Rechercher par nom, ville ou quartier..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* List */}
        <Card>
          <CardHeader>
            <CardTitle>Inscriptions ({filteredRegistrations.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {filteredRegistrations.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Aucune inscription trouvée.</p>
            ) : (
              <div className="space-y-4">
                {filteredRegistrations.map((registration) => (
                  <div
                    key={registration.id}
                    className="flex items-center gap-4 p-4 rounded-xl border border-border/50 hover:border-primary/30 transition-colors"
                  >
                    <img
                      src={registration.picture_url}
                      alt={registration.full_name}
                      className="w-14 h-14 rounded-xl object-cover flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-foreground truncate">{registration.full_name}</p>
                      <p className="text-sm text-muted-foreground truncate">{registration.city} - {registration.neighborhood}</p>
                      <div className="flex gap-2 mt-1 flex-wrap">
                        <Badge variant="secondary" className="text-xs">
                          {registration.job_type === 'babysitter' ? 'Babysitter' : 'Aide Ménagère'}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {registration.work_mode === 'staying' ? 'À demeure' : 'Venant'}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedRegistration(registration)}
                        title="Voir les détails"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingRegistration({...registration})}
                        title="Modifier"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => downloadPDF(registration)}
                        title="Télécharger PDF"
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeletingRegistration(registration)}
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Detail Modal */}
      <Dialog open={!!selectedRegistration} onOpenChange={() => setSelectedRegistration(null)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          {selectedRegistration && (
            <>
              <DialogHeader>
                <DialogTitle>Détails de l'inscription</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex justify-center">
                  <img
                    src={selectedRegistration.picture_url}
                    alt={selectedRegistration.full_name}
                    className="w-32 h-32 rounded-2xl object-cover"
                  />
                </div>
                <div className="space-y-3">
                  <DetailRow label="Nom complet" value={selectedRegistration.full_name} />
                  <div className="flex justify-between items-start py-2 border-b border-border/50">
                    <span className="text-muted-foreground text-sm">Document CNI</span>
                    <div className="flex items-center gap-2">
                      {isImageUrl(selectedRegistration.id_card_number) ? (
                        <Image className="w-4 h-4 text-muted-foreground" />
                      ) : (
                        <FileText className="w-4 h-4 text-muted-foreground" />
                      )}
                      <a 
                        href={selectedRegistration.id_card_number} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-primary hover:underline text-sm"
                      >
                        Voir le document
                      </a>
                    </div>
                  </div>
                  <DetailRow label="Téléphone" value={selectedRegistration.phone_number} />
                  <DetailRow label="Ville" value={selectedRegistration.city} />
                  <DetailRow label="Quartier" value={selectedRegistration.neighborhood} />
                  <DetailRow 
                    label="Type de service" 
                    value={selectedRegistration.job_type === 'babysitter' ? 'Babysitter' : 'Aide Ménagère'} 
                  />
                  <DetailRow 
                    label="Mode de travail" 
                    value={selectedRegistration.work_mode === 'staying' ? 'À demeure' : 'Venant'} 
                  />
                  <DetailRow 
                    label="Date d'inscription" 
                    value={new Date(selectedRegistration.created_at).toLocaleDateString('fr-FR')} 
                  />
                </div>
                <Button 
                  variant="hero" 
                  className="w-full"
                  onClick={() => downloadPDF(selectedRegistration)}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Télécharger PDF
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={!!editingRegistration} onOpenChange={() => setEditingRegistration(null)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          {editingRegistration && (
            <>
              <DialogHeader>
                <DialogTitle>Modifier l'inscription</DialogTitle>
                <DialogDescription>
                  Modifiez les informations de l'inscription ci-dessous.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="edit_full_name">Nom complet</Label>
                  <Input
                    id="edit_full_name"
                    value={editingRegistration.full_name}
                    onChange={(e) => setEditingRegistration({...editingRegistration, full_name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit_phone">Téléphone</Label>
                  <Input
                    id="edit_phone"
                    value={editingRegistration.phone_number}
                    onChange={(e) => setEditingRegistration({...editingRegistration, phone_number: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit_city">Ville</Label>
                  <Input
                    id="edit_city"
                    value={editingRegistration.city}
                    onChange={(e) => setEditingRegistration({...editingRegistration, city: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit_neighborhood">Quartier</Label>
                  <Input
                    id="edit_neighborhood"
                    value={editingRegistration.neighborhood}
                    onChange={(e) => setEditingRegistration({...editingRegistration, neighborhood: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Type de service</Label>
                  <Select 
                    value={editingRegistration.job_type}
                    onValueChange={(value: "babysitter" | "house_help") => 
                      setEditingRegistration({...editingRegistration, job_type: value})
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="babysitter">Babysitter</SelectItem>
                      <SelectItem value="house_help">Aide Ménagère</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Mode de travail</Label>
                  <Select 
                    value={editingRegistration.work_mode}
                    onValueChange={(value: "staying" | "coming") => 
                      setEditingRegistration({...editingRegistration, work_mode: value})
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="staying">À demeure (Staying)</SelectItem>
                      <SelectItem value="coming">Venant (Coming)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter className="mt-4">
                <Button variant="outline" onClick={() => setEditingRegistration(null)}>
                  Annuler
                </Button>
                <Button onClick={handleUpdate} disabled={isUpdating}>
                  {isUpdating ? "Enregistrement..." : "Enregistrer"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingRegistration} onOpenChange={() => setDeletingRegistration(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer l'inscription de {deletingRegistration?.full_name}? 
              Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Suppression..." : "Supprimer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

const DetailRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
    <span className="text-muted-foreground text-sm">{label}</span>
    <span className="font-medium text-foreground text-right max-w-[200px] truncate">{value}</span>
  </div>
);

const LoginForm = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ 
          email, 
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/admin`
          }
        });
        if (error) throw error;
        toast({
          title: "Compte créé!",
          description: "Vous pouvez maintenant vous connecter.",
        });
        setIsLogin(true);
      }
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md animate-scale-in">
        <CardHeader className="text-center">
          <div className="w-16 h-16 mx-auto rounded-xl bg-gradient-hero flex items-center justify-center mb-4">
            <Briefcase className="w-8 h-8 text-primary-foreground" />
          </div>
          <CardTitle>Espace Administrateur</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Input
                type="password"
                placeholder="Mot de passe"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" variant="hero" className="w-full" disabled={isLoading}>
              {isLoading ? "Chargement..." : isLogin ? "Se connecter" : "Créer un compte"}
            </Button>
          </form>
          <div className="mt-4 text-center">
            <button
              type="button"
              className="text-sm text-primary hover:underline"
              onClick={() => setIsLogin(!isLogin)}
            >
              {isLogin ? "Créer un compte admin" : "Déjà un compte? Se connecter"}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Admin;
