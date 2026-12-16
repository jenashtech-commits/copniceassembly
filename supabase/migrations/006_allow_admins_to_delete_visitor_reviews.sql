create policy "Admins can delete visitor reviews"
on public.visitor_reviews
for delete
to authenticated
using (public.is_admin());
