-- Add UPDATE and DELETE policies for registrations table
CREATE POLICY "Authenticated users can update registrations"
ON public.registrations
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Authenticated users can delete registrations"
ON public.registrations
FOR DELETE
TO authenticated
USING (true);