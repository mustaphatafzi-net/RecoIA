package com.recoia.recommendationservice.config;

import com.recoia.grpc.student.StudentProfileServiceGrpc;
import io.grpc.ManagedChannel;
import io.grpc.ManagedChannelBuilder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Prepare la connexion gRPC vers student-service. */
@Configuration
public class GrpcClientConfig {

    // le "tuyau" ouvert vers le serveur gRPC (sans chiffrement : tout tourne en local)
    @Bean(destroyMethod = "shutdown")
    public ManagedChannel studentChannel(@Value("${student.grpc.host}") String host,
                                         @Value("${student.grpc.port}") int port) {
        return ManagedChannelBuilder.forAddress(host, port).usePlaintext().build();
    }

    // le "telephone" : on appelle ses methodes comme des methodes Java normales
    @Bean
    public StudentProfileServiceGrpc.StudentProfileServiceBlockingStub studentStub(ManagedChannel studentChannel) {
        return StudentProfileServiceGrpc.newBlockingStub(studentChannel);
    }
}
