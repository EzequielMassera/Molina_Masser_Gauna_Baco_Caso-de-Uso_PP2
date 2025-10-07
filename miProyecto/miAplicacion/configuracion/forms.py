# Formularios para configuración
from django import forms
from miAplicacion.principal.models import TipoDePago
from .models import ConfiguracionReservas, ConfiguracionGeneral

class TipoDePagoForm(forms.ModelForm):
    class Meta:
        model = TipoDePago
        fields = ['nombre', 'descripcion', 'activo']
        widgets = {
            'nombre': forms.TextInput(attrs={'class': 'form-control'}),
            'descripcion': forms.Textarea(attrs={'class': 'form-control', 'rows': 3}),
            'activo': forms.CheckboxInput(attrs={'class': 'form-check-input'}),
        }

class ConfiguracionReservasForm(forms.ModelForm):
    class Meta:
        model = ConfiguracionReservas
        fields = ['horas_anticipacion', 'horas_minimas_entre_reservas', 'horas_expiracion_reserva']
        widgets = {
            'horas_anticipacion': forms.NumberInput(attrs={
                'class': 'form-control',
                'min': '1',
                'max': '24'
            }),
            'horas_minimas_entre_reservas': forms.NumberInput(attrs={
                'class': 'form-control',
                'min': '1',
                'max': '12'
            }),
            'horas_expiracion_reserva': forms.NumberInput(attrs={
                'class': 'form-control',
                'min': '1',
                'max': '24'
            }),
        }
        labels = {
            'horas_anticipacion': 'Horas de anticipación',
            'horas_minimas_entre_reservas': 'Horas mínimas entre reservas',
            'horas_expiracion_reserva': 'Horas para expiración de reserva',
        }
        help_texts = {
            'horas_anticipacion': 'Número de horas antes de una reserva para marcar la mesa como reservada.',
            'horas_minimas_entre_reservas': 'Número mínimo de horas que deben transcurrir entre reservas en la misma mesa.',
            'horas_expiracion_reserva': 'Número de horas después de la hora de reserva para marcar la reserva como expirada automáticamente.'
        }


class ConfiguracionGeneralForm(forms.ModelForm):
    class Meta:
        model = ConfiguracionGeneral
        fields = ['tamaño_grilla_salon', 'nombre_restaurante', 'telefono_contacto', 'email_contacto', 'direccion']
        widgets = {
            'tamaño_grilla_salon': forms.Select(attrs={
                'class': 'form-select',
                'id': 'id_tamano_grilla'
            }),
            'nombre_restaurante': forms.TextInput(attrs={
                'class': 'form-control',
                'placeholder': 'Nombre del restaurante'
            }),
            'telefono_contacto': forms.TextInput(attrs={
                'class': 'form-control',
                'placeholder': '(11) 1234-5678'
            }),
            'email_contacto': forms.EmailInput(attrs={
                'class': 'form-control',
                'placeholder': 'contacto@restaurante.com'
            }),
            'direccion': forms.Textarea(attrs={
                'class': 'form-control',
                'rows': 3,
                'placeholder': 'Dirección completa del restaurante'
            }),
        }
        labels = {
            'tamaño_grilla_salon': 'Tamaño de Grilla del Salón',
            'nombre_restaurante': 'Nombre del Restaurante',
            'telefono_contacto': 'Teléfono de Contacto',
            'email_contacto': 'Email de Contacto',
            'direccion': 'Dirección',
        }
        help_texts = {
            'tamaño_grilla_salon': 'Selecciona el tamaño de la grilla para organizar las mesas en el salón.',
            'nombre_restaurante': 'Nombre que aparecerá en el sistema.',
            'telefono_contacto': 'Teléfono de contacto del restaurante.',
            'email_contacto': 'Email de contacto del restaurante.',
            'direccion': 'Dirección física del restaurante.'
        }