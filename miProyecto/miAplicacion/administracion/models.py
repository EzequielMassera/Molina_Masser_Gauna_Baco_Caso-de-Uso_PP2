# Modelos de administracion: Categoria, Carta, Proveedores, Compra_proveedores
from django.db import models

class Categoria(models.Model):
    nombre=models.CharField(max_length=50,help_text="El nombre de la categoria.")
    borrado = models.BooleanField(default=False)

    def __str__(self):
        return self.nombre

    def save(self, *args, **kwargs):
        self.nombre = self.nombre.capitalize()
        super(Categoria, self).save(*args, **kwargs)

class Carta(models.Model):
    articulo = models.CharField(max_length=50, help_text="El nombre del producto.")
    precio = models.IntegerField(help_text="El precio del producto.")
    categoria = models.ForeignKey(Categoria, on_delete=models.CASCADE)
    cantidad = models.IntegerField(default=0, blank=True, null=True, help_text="La cantidad de productos.")
    descripcion = models.TextField(blank=True, null=True, help_text="La descripcion del producto.")
    borrado = models.BooleanField(default=False)

    def __str__(self):
        return self.articulo

    def save(self, *args, **kwargs):
        self.articulo = self.articulo.capitalize()
        if self.descripcion:
            self.descripcion = self.descripcion.capitalize()
        super(Carta, self).save(*args, **kwargs)

class Proveedores(models.Model):
    nombre=models.CharField(max_length=50,help_text="El nombre del proveedor.")
    apellido=models.CharField(max_length=50,help_text="El apellido del proveedor.")
    telefono=models.IntegerField(help_text="El telefono del proveedor.")
    direccion=models.CharField(blank=True, null=True, max_length=50,help_text="La direccion del proveedor.")
    email=models.EmailField(blank=True, null=True, help_text="El email del proveedor.")
    borrado = models.BooleanField(default=False)
    
    def __str__(self):
        return self.nombre + " " + self.apellido

    def save(self, *args, **kwargs):
        self.nombre = self.nombre.capitalize()
        self.apellido = self.apellido.capitalize()
        super(Proveedores, self).save(*args, **kwargs)

class Compra_proveedores(models.Model):
    Archivo=models.FileField(blank=True, null=True,upload_to='compras/', help_text="El archivo de la compra.")
    fecha_hora=models.DateTimeField(auto_now_add=True)
    proveedor=models.ForeignKey(Proveedores, on_delete=models.CASCADE)
    total=models.IntegerField(help_text="El total de la compra.")
    borrado = models.BooleanField(default=False)