# Formularios para gestioncaja
from django import forms
from .models import AperturaCaja

class AperturaCajaForm(forms.ModelForm):
    class Meta:
        model = AperturaCaja
        fields = ['saldo_inicial', 'observaciones']
        widgets = {
            'saldo_inicial': forms.NumberInput(attrs={'class': 'form-control'}),
            'observaciones': forms.Textarea(attrs={'class': 'form-control', 'rows': 3}),
        }
