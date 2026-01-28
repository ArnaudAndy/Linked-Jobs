import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { ArrowLeft, Upload, CheckCircle, Briefcase } from "lucide-react";
import { yaoundeNeighborhoods, type YaoundeDistrict } from "@/data/yaounde-neighborhoods";

const formSchema = z.object({
  full_name: z.string().min(2, "Le nom complet est requis").max(100),
  phone_number: z.string().min(8, "Le numéro de téléphone est requis").max(20),
  city: z.string().min(2, "La ville est requise").max(100),
  neighborhood: z.string().min(2, "Le quartier est requis").max(100),
  job_type: z.enum(["babysitter", "house_help"]),
  work_mode: z.enum(["staying", "coming"]),
});

type FormData = z.infer<typeof formSchema>;

interface RegistrationFormProps {
  onBack: () => void;
}

export const RegistrationForm = ({ onBack }: RegistrationFormProps) => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [idCardFile, setIdCardFile] = useState<File | null>(null);
  const [idCardFileName, setIdCardFileName] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [selectedDistrict, setSelectedDistrict] = useState<YaoundeDistrict | null>(null);

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(formSchema),
  });

  const jobType = watch("job_type");

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleIdCardChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIdCardFile(file);
      setIdCardFileName(file.name);
    }
  };

  const handleDistrictChange = (district: YaoundeDistrict) => {
    setSelectedDistrict(district);
    setValue("city", district);
    setValue("neighborhood", "");
  };

  const onSubmit = async (data: FormData) => {
    if (!imageFile) {
      toast({
        title: "Photo requise",
        description: "Veuillez ajouter votre photo de profil.",
        variant: "destructive",
      });
      return;
    }

    if (!idCardFile) {
      toast({
        title: "Document CNI requis",
        description: "Veuillez ajouter votre document CNI (PDF ou image).",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Upload profile image
      const imageExt = imageFile.name.split('.').pop();
      const imageFileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${imageExt}`;
      
      const { error: imageUploadError } = await supabase.storage
        .from('profiles')
        .upload(imageFileName, imageFile);

      if (imageUploadError) throw imageUploadError;

      const { data: imageUrlData } = supabase.storage
        .from('profiles')
        .getPublicUrl(imageFileName);

      // Upload ID card document
      const idCardExt = idCardFile.name.split('.').pop();
      const idCardFileNameStorage = `id-cards/${Date.now()}-${Math.random().toString(36).substring(7)}.${idCardExt}`;
      
      const { error: idCardUploadError } = await supabase.storage
        .from('profiles')
        .upload(idCardFileNameStorage, idCardFile);

      if (idCardUploadError) throw idCardUploadError;

      const { data: idCardUrlData } = supabase.storage
        .from('profiles')
        .getPublicUrl(idCardFileNameStorage);

      // Insert registration
      const { error: insertError } = await supabase
        .from('registrations')
        .insert([{
          full_name: data.full_name,
          id_card_number: idCardUrlData.publicUrl,
          phone_number: data.phone_number,
          city: data.city,
          neighborhood: data.neighborhood,
          job_type: data.job_type,
          work_mode: data.work_mode,
          picture_url: imageUrlData.publicUrl,
        }]);

      if (insertError) throw insertError;

      setIsSuccess(true);
      toast({
        title: "Inscription réussie!",
        description: "Votre profil a été enregistré avec succès.",
      });
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Une erreur s'est produite.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center animate-scale-in">
          <CardContent className="pt-12 pb-8">
            <div className="w-20 h-20 mx-auto rounded-full bg-primary/10 flex items-center justify-center mb-6">
              <CheckCircle className="w-10 h-10 text-primary" />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-4">Inscription Réussie!</h2>
            <p className="text-muted-foreground mb-8">
              Votre profil a été enregistré. Un administrateur examinera votre candidature.
            </p>
            <Button variant="hero" onClick={onBack}>
              Retour à l'accueil
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const districts = Object.keys(yaoundeNeighborhoods) as YaoundeDistrict[];

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      {/* Header */}
      <header className="container mx-auto mb-8">
        <Button variant="ghost" onClick={onBack} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Retour
        </Button>
      </header>

      <div className="container mx-auto max-w-2xl">
        <Card className="animate-fade-up">
          <CardHeader className="text-center pb-8">
            <div className="w-16 h-16 mx-auto rounded-xl bg-gradient-hero flex items-center justify-center mb-4">
              <Briefcase className="w-8 h-8 text-primary-foreground" />
            </div>
            <CardTitle className="text-2xl">Inscrivez-vous</CardTitle>
            <CardDescription>Remplissez le formulaire pour rejoindre Linked Jobs</CardDescription>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Photo Upload */}
              <div className="space-y-2">
                <Label>Photo de profil *</Label>
                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 rounded-xl border-2 border-dashed border-border overflow-hidden bg-muted flex items-center justify-center">
                    {imagePreview ? (
                      <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Upload className="w-8 h-8 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="cursor-pointer"
                    />
                    <p className="text-xs text-muted-foreground mt-1">JPG, PNG jusqu'à 5MB</p>
                  </div>
                </div>
              </div>

              {/* Full Name */}
              <div className="space-y-2">
                <Label htmlFor="full_name">Nom complet *</Label>
                <Input
                  id="full_name"
                  placeholder="Jean Dupont"
                  {...register("full_name")}
                />
                {errors.full_name && (
                  <p className="text-sm text-destructive">{errors.full_name.message}</p>
                )}
              </div>

              {/* ID Card Document Upload */}
              <div className="space-y-2">
                <Label>Document CNI (PDF ou Image) *</Label>
                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 rounded-xl border-2 border-dashed border-border overflow-hidden bg-muted flex items-center justify-center">
                    {idCardFileName ? (
                      <div className="text-center p-2">
                        <Upload className="w-6 h-6 text-primary mx-auto mb-1" />
                        <p className="text-xs text-muted-foreground truncate max-w-[80px]">{idCardFileName}</p>
                      </div>
                    ) : (
                      <Upload className="w-8 h-8 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1">
                    <Input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={handleIdCardChange}
                      className="cursor-pointer"
                    />
                    <p className="text-xs text-muted-foreground mt-1">PDF, JPG, PNG jusqu'à 10MB</p>
                  </div>
                </div>
              </div>

              {/* Phone Number */}
              <div className="space-y-2">
                <Label htmlFor="phone_number">Numéro de téléphone *</Label>
                <Input
                  id="phone_number"
                  placeholder="+237 6XX XXX XXX"
                  {...register("phone_number")}
                />
                {errors.phone_number && (
                  <p className="text-sm text-destructive">{errors.phone_number.message}</p>
                )}
              </div>

              {/* City & Neighborhood */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Arrondissement *</Label>
                  <Select onValueChange={handleDistrictChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionnez un arrondissement" />
                    </SelectTrigger>
                    <SelectContent>
                      {districts.map((district) => (
                        <SelectItem key={district} value={district}>
                          {district}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.city && (
                    <p className="text-sm text-destructive">{errors.city.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Quartier *</Label>
                  <Select 
                    onValueChange={(value) => setValue("neighborhood", value)}
                    disabled={!selectedDistrict}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={selectedDistrict ? "Sélectionnez un quartier" : "Choisissez d'abord l'arrondissement"} />
                    </SelectTrigger>
                    <SelectContent>
                      {selectedDistrict && yaoundeNeighborhoods[selectedDistrict].map((neighborhood) => (
                        <SelectItem key={neighborhood} value={neighborhood}>
                          {neighborhood}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.neighborhood && (
                    <p className="text-sm text-destructive">{errors.neighborhood.message}</p>
                  )}
                </div>
              </div>

              {/* Job Type */}
              <div className="space-y-2">
                <Label>Type de service *</Label>
                <Select onValueChange={(value: "babysitter" | "house_help") => setValue("job_type", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionnez un service" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="babysitter">Babysitter</SelectItem>
                    <SelectItem value="house_help">Aide Ménagère</SelectItem>
                  </SelectContent>
                </Select>
                {errors.job_type && (
                  <p className="text-sm text-destructive">{errors.job_type.message}</p>
                )}
              </div>

              {/* Work Mode */}
              {jobType && (
                <div className="space-y-2 animate-fade-up">
                  <Label>Mode de travail *</Label>
                  <Select onValueChange={(value: "staying" | "coming") => setValue("work_mode", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="À demeure ou venant?" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="staying">À demeure (Staying)</SelectItem>
                      <SelectItem value="coming">Venant (Coming)</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.work_mode && (
                    <p className="text-sm text-destructive">{errors.work_mode.message}</p>
                  )}
                </div>
              )}

              <Button 
                type="submit" 
                variant="hero" 
                size="lg" 
                className="w-full"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Envoi en cours..." : "Soumettre mon inscription"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
