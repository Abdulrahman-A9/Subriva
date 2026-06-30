from django.urls import path
from . import views

app_name = 'files'

urlpatterns = [
    path('',                           views.FileListView.as_view(),         name='list'),
    path('presign-upload/',            views.PresignedUploadView.as_view(),  name='presign-upload'),
    path('<uuid:file_id>/download/',   views.PresignedDownloadView.as_view(),name='download'),
    path('<uuid:file_id>/',            views.FileDeleteView.as_view(),       name='delete'),
]
