# Run once in Google Cloud Shell (free, no billing), signed in as the owner of nile-crafted-studio. Makes the robot account
# that copies Google Analytics numbers into the studio desk. No key or password is created.
set -e
P=nile-crafted-studio; N=557986122676; SA=studio-stats@$P.iam.gserviceaccount.com
gcloud config set project $P
gcloud services enable analyticsdata.googleapis.com iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com
gcloud iam service-accounts create studio-stats --display-name="Studio desk numbers"
# may write to the database, may not read or delete anything in it
gcloud iam roles create studioStatsWriter --project=$P --title="Studio desk writer" --permissions=datastore.entities.create,datastore.entities.update
gcloud projects add-iam-policy-binding $P --member=serviceAccount:$SA --role=projects/$P/roles/studioStatsWriter --condition=None
gcloud iam workload-identity-pools create github --location=global --display-name="GitHub"
# only the main branch of this one repository
gcloud iam workload-identity-pools providers create-oidc site --location=global --workload-identity-pool=github --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
  --attribute-condition="assertion.repository=='BishoySid/nilecraftedstudio-site' && assertion.ref=='refs/heads/main'"
gcloud iam service-accounts add-iam-policy-binding $SA --role=roles/iam.workloadIdentityUser --member="principalSet://iam.googleapis.com/projects/$N/locations/global/workloadIdentityPools/github/attribute.repository/BishoySid/nilecraftedstudio-site"
echo "Done. Now add $SA as a Viewer in Google Analytics (Admin > Property access management > Nile Crafted Studio)."
